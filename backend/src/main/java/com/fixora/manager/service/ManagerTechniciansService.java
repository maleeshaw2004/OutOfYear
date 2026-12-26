package com.fixora.manager.service;

import com.fixora.dto.TechnicianRegistrationRequest;
import com.fixora.entity.User;
import com.fixora.property.ManagerPropertyRepository;
import com.fixora.technician.TechnicianAssignmentService;
import com.fixora.technician.TechnicianService;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ManagerTechniciansService {
    private static final List<String> SKILLS = List.of("HVAC", "Plumbing", "Electrical", "Carpentry", "General");

    private final JdbcTemplate jdbc;
    private final ManagerPropertyRepository managerProperties;
    private final TechnicianService registration;
    private final TechnicianAssignmentService assignments;

    public ManagerTechniciansService(JdbcTemplate jdbc, ManagerPropertyRepository managerProperties,
                                     TechnicianService registration, TechnicianAssignmentService assignments) {
        this.jdbc = jdbc;
        this.managerProperties = managerProperties;
        this.registration = registration;
        this.assignments = assignments;
    }

    @Transactional(readOnly = true)
    public List<TechnicianRow> list(long managerId) {
        return jdbc.query("""
                WITH assigned AS (
                    SELECT technician_id, bool_or(assignment_status = 'ACCEPTED') AS accepted
                    FROM technician_property_assignments
                    WHERE manager_id = ? AND assignment_status IN ('PENDING', 'ACCEPTED')
                    GROUP BY technician_id
                ),
                work AS (
                    SELECT technician_id,
                           count(*) FILTER (WHERE ticket_status IN ('OPEN', 'ASSIGNED', 'IN_PROGRESS')) AS workload,
                           count(*) FILTER (WHERE ticket_status = 'COMPLETED') AS completed
                    FROM maintenance_tickets
                    JOIN customer_property USING (manager_id, property_id)
                    WHERE manager_id = ? AND technician_id IS NOT NULL AND archived_at IS NULL
                    GROUP BY technician_id
                )
                SELECT u.id, concat_ws(' ', u.first_name, u.last_name) AS name, u.email, u.phone,
                       tp.qualification, tp.experience_years,
                       ARRAY(SELECT skill FROM technician_skills WHERE technician_id = u.id ORDER BY skill) AS skills,
                       tp.specialization, coalesce(w.workload, 0) AS workload,
                       coalesce(w.completed, 0) AS completed,
                       CASE WHEN NOT u.is_active OR u.account_status <> 'ACTIVE' THEN 'Inactive'
                            WHEN NOT a.accepted THEN 'Pending'
                            WHEN NOT tp.available THEN 'Unavailable'
                            WHEN w.workload > 0 THEN 'On Work'
                            ELSE 'Available' END AS status
                FROM assigned a
                JOIN users u ON u.id = a.technician_id
                JOIN technician_profiles tp ON tp.user_id = u.id
                LEFT JOIN work w ON w.technician_id = u.id
                ORDER BY name, u.id
                """, (row, number) -> {
            String[] skills = (String[]) row.getArray("skills").getArray();
            List<String> skillList = skills.length == 0 ? List.of(row.getString("specialization")) : List.of(skills);
            return new TechnicianRow("TECH-" + row.getLong("id"), row.getString("name"),
                    row.getString("email"), row.getString("phone"), skillList, row.getString("qualification"),
                    row.getInt("experience_years"), row.getString("status"), row.getLong("workload"),
                    row.getLong("completed"));
        }, managerId, managerId);
    }

    @Transactional(readOnly = true)
    public List<PropertyOption> properties(long managerId) {
        return jdbc.query("""
                SELECT p.id, p.property_name
                FROM customer_property cp JOIN properties p ON p.id = cp.property_id
                WHERE cp.manager_id = ? ORDER BY p.property_name, p.id
                """, (row, number) -> new PropertyOption(row.getLong("id"), row.getString("property_name")), managerId);
    }

    @Transactional
    public void add(User manager, TechnicianRegistrationRequest request, long propertyId,
                    String nic, List<String> skills, boolean available) {
        if (!managerProperties.existsByManagerIdAndPropertyId(manager.getId(), propertyId)) {
            throw new IllegalArgumentException("Choose a property you manage.");
        }
        String normalizedNic = nic.trim().toUpperCase(Locale.ROOT);
        if (!normalizedNic.matches("(?:[0-9]{12}|[0-9]{9}[VX])")) {
            throw new IllegalArgumentException("Enter a Sri Lankan NIC with 12 digits or 9 digits followed by V or X.");
        }
        String phone = clean(request.getPhone()).replaceAll("[\\s()-]", "");
        if (phone.matches("0[1-9][0-9]{8}")) phone = "+94" + phone.substring(1);
        if (!phone.matches("\\+94[1-9][0-9]{8}")) {
            throw new IllegalArgumentException("Enter a Sri Lankan phone number in 0XXXXXXXXX or +94XXXXXXXXX format.");
        }
        if (skills.isEmpty() || !SKILLS.containsAll(skills)) {
            throw new IllegalArgumentException("Choose at least one supported skill.");
        }
        if (!clean(request.getUsername()).matches("[a-zA-Z0-9_.-]{3,50}")) {
            throw new IllegalArgumentException("Use 3 to 50 letters, numbers, dots, underscores or hyphens in the username.");
        }
        if (clean(request.getFirstName()).length() > 100 || clean(request.getLastName()).length() > 100
                || clean(request.getEmail()).length() > 150 || clean(request.getQualification()).length() > 200) {
            throw new IllegalArgumentException("Names must be at most 100 characters, email 150, and qualification 200.");
        }
        if (request.getPassword() != null && request.getPassword().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("Password must be no more than 72 UTF-8 bytes.");
        }
        if (Boolean.TRUE.equals(jdbc.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM technician_profiles WHERE nic = ?)
                    OR EXISTS (SELECT 1 FROM users WHERE resident_nic = ? OR lower(email) = ?)
                """, Boolean.class, normalizedNic, normalizedNic, clean(request.getEmail()).toLowerCase(Locale.ROOT)))) {
            throw new IllegalArgumentException("That email or NIC is already registered.");
        }

        request.setPhone(phone);
        request.setSpecialization(skills.get(0));
        try {
            long technicianId = registration.registerTechnician(request).getUserId();
            // Flush the profile before updating its extra fields with JDBC.
            assignments.assignTechnician(manager, technicianId, propertyId);
            jdbc.update("UPDATE technician_profiles SET nic = ?, available = ? WHERE user_id = ?",
                    normalizedNic, available, technicianId);
            for (String skill : skills.stream().distinct().toList()) {
                jdbc.update("INSERT INTO technician_skills (technician_id, skill) VALUES (?, ?)", technicianId, skill);
            }
        } catch (DataIntegrityViolationException exception) {
            throw new IllegalArgumentException("That technician or assignment already exists.");
        }
    }

    private String clean(String value) {
        return value == null ? "" : value.trim();
    }

    public record PropertyOption(long id, String name) {}

    public record TechnicianRow(String id, String name, String email, String phone, List<String> skills,
                                String qualification, int experience, String status, long workload, long completed) {}
}
