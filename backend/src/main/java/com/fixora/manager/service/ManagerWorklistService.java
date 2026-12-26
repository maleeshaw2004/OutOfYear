package com.fixora.manager.service;

import com.fixora.entity.User;
import com.fixora.ticket.dto.AssignTicketRequest;
import com.fixora.ticket.service.ManagerMaintenanceTicketService;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ManagerWorklistService {
    private static final ZoneId COLOMBO = ZoneId.of("Asia/Colombo");
    private final JdbcTemplate jdbc;
    private final ManagerMaintenanceTicketService tickets;

    public ManagerWorklistService(JdbcTemplate jdbc, ManagerMaintenanceTicketService tickets) {
        this.jdbc = jdbc;
        this.tickets = tickets;
    }

    @Transactional(readOnly = true)
    public Worklist read(long managerId, LocalDate start, LocalDate end) {
        if (end.isBefore(start) || start.getYear() < 1 || end.getYear() > 9999
                || ChronoUnit.DAYS.between(start, end) >= 366) {
            throw new IllegalArgumentException("Choose an ordered date range of up to 366 days.");
        }
        List<Job> jobs = jdbc.query("""
                SELECT t.id, t.title, t.priority, t.ticket_status, t.due_date, t.technician_id, t.property_id,
                       concat_ws(' · ', p.property_name, b.building_name, u.unit_number) AS location
                FROM maintenance_tickets t
                JOIN customer_property cp USING (manager_id, property_id)
                JOIN properties p ON p.id = t.property_id
                JOIN units u ON u.id = t.unit_id
                JOIN floors f ON f.id = u.floor_id
                JOIN buildings b ON b.id = f.building_id AND b.property_id = t.property_id
                WHERE t.manager_id = ? AND t.archived_at IS NULL AND t.ticket_status <> 'CANCELLED'
                  AND t.due_date BETWEEN ? AND ?
                ORDER BY t.due_date, t.id
                """, (row, index) -> new Job(row.getLong("id"), row.getString("title"),
                row.getString("priority"), row.getString("ticket_status"),
                row.getObject("due_date", LocalDate.class), row.getObject("technician_id", Long.class),
                row.getLong("property_id"), row.getString("location")), managerId, start, end);

        List<Technician> technicians = jdbc.query("""
                SELECT a.id, u.id AS technician_id, concat_ws(' ', u.first_name, u.last_name) AS name,
                       p.property_name, tp.specialization
                FROM technician_property_assignments a
                JOIN customer_property cp USING (manager_id, property_id)
                JOIN users u ON u.id = a.technician_id
                JOIN technician_profiles tp ON tp.user_id = u.id
                JOIN properties p ON p.id = a.property_id
                WHERE a.manager_id = ? AND a.assignment_status = 'ACCEPTED'
                  AND u.is_active AND u.account_status = 'ACTIVE' AND tp.available
                ORDER BY name, p.property_name, a.id
                """, (row, index) -> new Technician(row.getLong("id"), row.getLong("technician_id"),
                row.getString("name"), row.getString("property_name"), row.getString("specialization")), managerId);

        List<Slot> slots = jdbc.query("""
                SELECT s.id, s.technician_id, s.property_id, s.starts_at, s.ends_at,
                       concat_ws(' ', u.first_name, u.last_name) AS name, p.property_name
                FROM technician_time_slots s
                JOIN technician_property_assignments a USING (manager_id, property_id, technician_id)
                JOIN users u ON u.id = s.technician_id
                JOIN technician_profiles tp ON tp.user_id = u.id
                JOIN properties p ON p.id = s.property_id
                LEFT JOIN maintenance_tickets t ON t.id = s.ticket_id AND t.technician_id = s.technician_id
                    AND t.archived_at IS NULL AND t.ticket_status IN ('ASSIGNED', 'IN_PROGRESS')
                WHERE s.manager_id = ? AND a.assignment_status = 'ACCEPTED'
                  AND u.is_active AND u.account_status = 'ACTIVE' AND tp.available AND t.id IS NULL
                  AND s.starts_at >= ? AND s.starts_at < ? AND s.starts_at > now()
                ORDER BY s.starts_at, s.id
                """, (row, index) -> new Slot(row.getLong("id"), row.getLong("technician_id"),
                row.getLong("property_id"), row.getString("name"), row.getString("property_name"),
                row.getObject("starts_at", OffsetDateTime.class), row.getObject("ends_at", OffsetDateTime.class)),
                managerId, start.atStartOfDay(COLOMBO).toOffsetDateTime(),
                end.plusDays(1).atStartOfDay(COLOMBO).toOffsetDateTime());
        return new Worklist(jobs, technicians, slots);
    }

    @Transactional
    public void addSlot(long managerId, long assignmentId, LocalDate date, LocalTime start, LocalTime end) {
        if (date == null || start == null || end == null || date.getYear() > 9999
                || !end.isAfter(start) || start.getSecond() != 0 || end.getSecond() != 0
                || start.getNano() != 0 || end.getNano() != 0) {
            throw new IllegalArgumentException("Choose a date and an end time after the start time.");
        }
        OffsetDateTime from = date.atTime(start).atZone(COLOMBO).toOffsetDateTime();
        OffsetDateTime until = date.atTime(end).atZone(COLOMBO).toOffsetDateTime();
        long minutes = Duration.between(from, until).toMinutes();
        if (!from.isAfter(OffsetDateTime.now(COLOMBO)) || !List.of(60L, 120L, 240L).contains(minutes)) {
            throw new IllegalArgumentException("Choose a future slot of 1, 2 or 4 hours in Sri Lanka.");
        }

        // Lock the technician so two requests cannot add overlapping slots.
        var assignments = jdbc.query("""
                SELECT a.technician_id, a.property_id
                FROM technician_property_assignments a
                JOIN customer_property cp USING (manager_id, property_id)
                JOIN users u ON u.id = a.technician_id
                JOIN technician_profiles tp ON tp.user_id = u.id
                WHERE a.id = ? AND a.manager_id = ? AND a.assignment_status = 'ACCEPTED'
                  AND u.is_active AND u.account_status = 'ACTIVE' AND tp.available
                FOR UPDATE OF u
                """, (row, index) -> new long[] {row.getLong(1), row.getLong(2)}, assignmentId, managerId);
        if (assignments.isEmpty()) throw new IllegalArgumentException("Choose an available technician assigned to your property.");
        long[] assignment = assignments.get(0);
        boolean overlaps = Boolean.TRUE.equals(jdbc.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM technician_time_slots
                    WHERE technician_id = ? AND starts_at < ? AND ends_at > ?)
                """, Boolean.class, assignment[0], until, from));
        if (overlaps) throw new IllegalArgumentException("This technician already has a slot during that time.");
        jdbc.update("""
                INSERT INTO technician_time_slots (technician_id, manager_id, property_id, starts_at, ends_at)
                VALUES (?, ?, ?, ?, ?)
                """, assignment[0], managerId, assignment[1], from, until);
    }

    @Transactional
    public void book(User manager, long ticketId, long slotId) {
        var slots = jdbc.query("""
                SELECT s.technician_id, s.starts_at, s.ends_at, t.priority
                FROM technician_time_slots s
                JOIN maintenance_tickets t ON t.property_id = s.property_id AND t.manager_id = s.manager_id
                WHERE s.id = ? AND s.manager_id = ? AND t.id = ?
                  AND t.archived_at IS NULL AND s.starts_at > now()
                """, (row, index) -> {
            OffsetDateTime start = row.getObject("starts_at", OffsetDateTime.class);
            OffsetDateTime end = row.getObject("ends_at", OffsetDateTime.class);
            return new AssignTicketRequest(row.getLong("technician_id"),
                    start.atZoneSameInstant(COLOMBO).toLocalDate(), row.getString("priority"),
                    (int) Duration.between(start, end).toMinutes(), null);
        }, slotId, manager.getId(), ticketId);
        if (slots.isEmpty()) throw new IllegalArgumentException("Choose a future slot at the ticket's property.");
        AssignTicketRequest slot = slots.get(0);
        String note = tickets.getTicket(manager, ticketId).getAssignmentNote();
        tickets.assignTechnician(manager, ticketId, new AssignTicketRequest(
                slot.technicianId(), slot.dueDate(), slot.priority(), slot.estimatedMinutes(), note));

        // Recheck availability after obtaining the slot lock.
        jdbc.queryForObject("SELECT id FROM technician_time_slots WHERE id = ? FOR UPDATE", Long.class, slotId);
        // If another manager request booked this slot first, roll back the assignment too.
        int reserved = jdbc.update("""
                UPDATE technician_time_slots s SET ticket_id = ?
                WHERE s.id = ? AND s.manager_id = ? AND s.starts_at > now()
                  AND NOT EXISTS (
                      SELECT 1 FROM maintenance_tickets t WHERE t.id = s.ticket_id
                      AND t.technician_id = s.technician_id AND t.archived_at IS NULL
                      AND t.ticket_status IN ('ASSIGNED', 'IN_PROGRESS')
                  )
                """, ticketId, slotId, manager.getId());
        if (reserved == 0) throw new IllegalArgumentException("This slot is no longer available.");
    }

    public record Worklist(List<Job> jobs, List<Technician> technicians, List<Slot> slots) {}
    public record Job(long id, String title, String priority, String status, LocalDate due,
                      Long technicianId, long propertyId, String location) {}
    public record Technician(long assignmentId, long technicianId, String name, String property, String skill) {}
    public record Slot(long id, long technicianId, long propertyId, String name, String property,
                       OffsetDateTime start, OffsetDateTime end) {}
}
