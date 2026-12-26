package com.fixora.manager.service;

import com.fixora.dto.ResidentRegistrationRequest;
import com.fixora.dto.ResidentRegistrationResponse;
import com.fixora.resident.ResidentRegistrationService;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ManagerResidentsService {
    private final JdbcTemplate jdbc;
    private final ResidentRegistrationService registration;

    public ManagerResidentsService(JdbcTemplate jdbc, ResidentRegistrationService registration) {
        this.jdbc = jdbc;
        this.registration = registration;
    }

    @Transactional(readOnly = true)
    public List<ResidentRow> list(long managerId) {
        return jdbc.query("""
                SELECT rp.id, r.id AS resident_id, concat_ws(' ', r.first_name, r.last_name) AS name,
                       r.email, r.phone, b.building_name, b.id AS building_id, u.unit_number,
                       rp.application_status, rp.moved_out_date,
                       CASE WHEN rp.application_status = 'MOVED_OUT' THEN 'Moved Out'
                            WHEN rp.application_status = 'PENDING' THEN 'Pending'
                            WHEN r.account_status <> 'ACTIVE' OR NOT r.is_active THEN 'Inactive'
                            WHEN rp.move_in_date > (now() AT TIME ZONE 'Asia/Colombo')::date THEN 'Pending'
                            ELSE 'Active' END AS status,
                       rp.move_in_date,
                       count(t.id) FILTER (WHERE t.ticket_status IN ('OPEN', 'ASSIGNED', 'IN_PROGRESS')) AS open_tickets,
                       (array_agg(t.title ORDER BY t.created_at DESC, t.id DESC))[1] AS latest_ticket
                FROM resident_property rp
                JOIN customer_property cp ON cp.property_id = rp.property_id
                JOIN users r ON r.id = rp.resident_id
                JOIN units u ON u.id = rp.unit_id
                JOIN floors f ON f.id = u.floor_id
                JOIN buildings b ON b.id = f.building_id AND b.property_id = rp.property_id
                LEFT JOIN maintenance_tickets t ON t.resident_id = r.id AND t.unit_id = u.id
                     AND t.manager_id = cp.manager_id AND t.property_id = rp.property_id AND t.archived_at IS NULL
                WHERE cp.manager_id = ? AND rp.application_status IN ('PENDING', 'APPROVED', 'MOVED_OUT')
                GROUP BY rp.id, r.id, b.id, u.id
                ORDER BY name, rp.id
                """, (row, number) -> new ResidentRow(row.getLong("id"),
                "RES-" + row.getLong("resident_id"), row.getString("name"), row.getString("email"),
                row.getString("phone"), row.getLong("building_id"), row.getString("building_name"),
                row.getString("unit_number"), row.getString("status"),
                row.getObject("move_in_date", LocalDate.class), row.getLong("open_tickets"),
                row.getString("latest_ticket"), "APPROVED".equals(row.getString("application_status")),
                row.getObject("moved_out_date", LocalDate.class)), managerId);
    }

    @Transactional(readOnly = true)
    public List<Room> rooms(long managerId) {
        return jdbc.query("""
                SELECT p.id AS property_id, p.property_name, b.id AS building_id, b.building_name,
                       f.id AS floor_id, f.floor_name, u.id AS unit_id, u.unit_number
                FROM customer_property cp
                JOIN properties p ON p.id = cp.property_id
                JOIN buildings b ON b.property_id = p.id
                JOIN floors f ON f.building_id = b.id
                JOIN units u ON u.floor_id = f.id
                WHERE cp.manager_id = ? AND u.availability_status = 'AVAILABLE'
                  AND NOT EXISTS (
                      SELECT 1 FROM resident_property rp WHERE rp.unit_id = u.id
                      AND rp.application_status IN ('PENDING', 'APPROVED')
                  )
                ORDER BY p.property_name, b.building_name, f.floor_number, u.unit_number, u.id
                """, (row, number) -> new Room(row.getLong("property_id"), row.getString("property_name"),
                row.getLong("building_id"), row.getString("building_name"), row.getLong("floor_id"),
                row.getString("floor_name"), row.getLong("unit_id"), row.getString("unit_number")), managerId);
    }

    @Transactional
    public ResidentRegistrationResponse add(long managerId, AddResident form) {
        String firstName = clean(form.firstName());
        String lastName = clean(form.lastName());
        String username = clean(form.username());
        String email = clean(form.email()).toLowerCase(Locale.ROOT);
        String nic = clean(form.nic()).toUpperCase(Locale.ROOT);
        String phone = normalizePhone(form.phone());

        if (firstName.isEmpty() || lastName.isEmpty() || firstName.length() > 100 || lastName.length() > 100) {
            throw new IllegalArgumentException("Enter a first and last name, each up to 100 characters.");
        }
        if (!username.matches("[a-zA-Z0-9_.-]{3,50}")) {
            throw new IllegalArgumentException("Use 3 to 50 letters, numbers, dots, underscores or hyphens for the username.");
        }
        if (email.length() > 150 || !email.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+")) {
            throw new IllegalArgumentException("Enter a valid email address.");
        }
        if (form.password() == null || form.password().isBlank() || form.password().length() < 8
                || form.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("Use a password with at least 8 characters and no more than 72 UTF-8 bytes.");
        }
        if (!nic.matches("(?:[0-9]{9}[VX]|[0-9]{12})")) {
            throw new IllegalArgumentException("Enter a Sri Lankan NIC with 12 digits or 9 digits followed by V or X.");
        }
        if (form.moveInDate() != null && (form.moveInDate().getYear() > 9999
                || form.moveInDate().isBefore(LocalDate.now(ZoneId.of("Asia/Colombo"))))) {
            throw new IllegalArgumentException("Move-in date must be today or later in Sri Lanka.");
        }

        Room room = rooms(managerId).stream()
                .filter(option -> form.unitId() != null && option.unitId() == form.unitId())
                .findFirst().orElseThrow(() -> new IllegalArgumentException("Choose an available room at a property you manage."));
        boolean alreadyRegistered = Boolean.TRUE.equals(jdbc.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM users WHERE lower(email) = ? OR resident_nic = ?)
                """, Boolean.class, email, nic));
        if (alreadyRegistered) throw new IllegalArgumentException("This email or NIC is already registered.");

        // Reuse the same account creation and room reservation used by resident registration.
        ResidentRegistrationRequest request = new ResidentRegistrationRequest();
        request.setFirstName(firstName);
        request.setLastName(lastName);
        request.setUsername(username);
        request.setEmail(email);
        request.setPhone(phone);
        request.setPassword(form.password());
        request.setPropertyId(room.propertyId());
        request.setUnitId(room.unitId());
        try {
            ResidentRegistrationResponse saved = registration.registerResident(request);
            jdbc.update("UPDATE users SET resident_nic = ? WHERE id = ?", nic, saved.getResidentId());
            jdbc.update("UPDATE resident_property SET move_in_date = ? WHERE resident_id = ? AND unit_id = ?",
                    form.moveInDate(), saved.getResidentId(), room.unitId());
            return saved;
        } catch (DataIntegrityViolationException exception) {
            throw new IllegalArgumentException("That username, email, NIC or room is already in use.");
        }
    }

    private String clean(String value) {
        return value == null ? "" : value.trim();
    }

    private String normalizePhone(String value) {
        String phone = clean(value).replaceAll("[\\s()-]", "");
        if (phone.matches("0[1-9][0-9]{8}")) return "+94" + phone.substring(1);
        if (phone.matches("\\+94[1-9][0-9]{8}")) return phone;
        throw new IllegalArgumentException("Use a Sri Lankan phone number in 0XXXXXXXXX or +94XXXXXXXXX format.");
    }

    public record ResidentRow(long id, String residentId, String name, String email, String phone,
                              long buildingId, String block, String room, String status, LocalDate moveInDate,
                              long openTickets, String latestTicket, boolean canMoveOut, LocalDate movedOutDate) {}

    public void moveOut(long managerId, long applicationId) {
        int updated = jdbc.update("""
                UPDATE resident_property rp
                SET application_status = 'MOVED_OUT', moved_out_date = (now() AT TIME ZONE 'Asia/Colombo')::date
                WHERE rp.id = ? AND rp.application_status = 'APPROVED'
                  AND EXISTS (SELECT 1 FROM customer_property cp
                              WHERE cp.property_id = rp.property_id AND cp.manager_id = ?)
                """, applicationId, managerId);
        if (updated == 0) throw new IllegalArgumentException("No approved room assignment found for this resident.");
    }

    public record Room(long propertyId, String propertyName, long buildingId, String buildingName,
                       long floorId, String floorName, long unitId, String unitNumber) {}

    public record AddResident(Long unitId, String firstName, String lastName, String username,
                              String email, String phone, String nic, String password, LocalDate moveInDate) {}
}
