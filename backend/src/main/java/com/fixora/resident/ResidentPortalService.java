package com.fixora.resident;

import com.fixora.ticket.service.TicketActivityService;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ResidentPortalService {
    private final JdbcTemplate jdbc;
    private final PasswordEncoder passwords;
    private final TicketActivityService activity;

    public ResidentPortalService(JdbcTemplate jdbc, PasswordEncoder passwords, TicketActivityService activity) {
        this.jdbc = jdbc;
        this.passwords = passwords;
        this.activity = activity;
    }

    public List<Map<String, Object>> notices(long resident) {
        return jdbc.queryForList("""
                SELECT DISTINCT e.id, e.title, e.description, e.event_type AS type, e.affected_area AS area,
                       p.property_name AS property, e.starts_at AS "startsAt", e.ends_at AS "endsAt"
                FROM notifications n JOIN property_events e ON e.id=n.event_id
                JOIN properties p ON p.id=e.property_id
                WHERE n.user_id=? AND e.cancelled_at IS NULL AND EXISTS (
                    SELECT 1 FROM resident_property rp JOIN units u ON u.id=rp.unit_id
                    JOIN floors f ON f.id=u.floor_id JOIN buildings b ON b.id=f.building_id
                    WHERE rp.resident_id=n.user_id AND rp.property_id=e.property_id
                      AND rp.application_status='APPROVED'
                      AND (e.affected_area='Whole property' OR e.affected_area=b.building_name)
                )
                ORDER BY e.starts_at DESC, e.id DESC
                """, resident);
    }

    public List<Map<String, Object>> notifications(long resident) {
        return jdbc.queryForList("""
                SELECT n.id, n.title, n.message, n.is_read AS read, n.created_at AS "createdAt",
                       t.id AS "ticketId", n.event_id AS "eventId"
                FROM notifications n LEFT JOIN maintenance_tickets t ON t.id=n.ticket_id AND t.resident_id=n.user_id
                LEFT JOIN resident_preferences p ON p.resident_id=n.user_id
                WHERE n.user_id=?
                  AND (n.ticket_id IS NULL OR coalesce(p.ticket_alerts,true))
                  AND (n.event_id IS NULL OR coalesce(p.notice_alerts,true))
                ORDER BY n.created_at DESC, n.id DESC
                """, resident);
    }

    public void markRead(long resident, Long id) {
        if (id == null) {
            jdbc.update("""
                    UPDATE notifications n SET is_read=true WHERE n.user_id=? AND NOT n.is_read
                    AND NOT EXISTS (SELECT 1 FROM resident_preferences p WHERE p.resident_id=n.user_id
                        AND ((n.ticket_id IS NOT NULL AND NOT p.ticket_alerts)
                            OR (n.event_id IS NOT NULL AND NOT p.notice_alerts)))
                    """, resident);
        } else if (jdbc.update("UPDATE notifications SET is_read=true WHERE id=? AND user_id=?", id, resident) == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found.");
        }
    }

    public Map<String, Object> profile(long resident) {
        return jdbc.queryForMap("""
                SELECT first_name AS "firstName", last_name AS "lastName", username, email, coalesce(phone,'') AS phone
                FROM users WHERE id=?
                """, resident);
    }

    @Transactional
    public Map<String, Object> updateProfile(long resident, Profile form) {
        String first = required(form.firstName(), "First name", 100);
        String last = required(form.lastName(), "Last name", 100);
        String email = required(form.email(), "Email", 150).toLowerCase(Locale.ROOT);
        String phone = form.phone() == null ? "" : form.phone().strip().replaceAll("[ ()-]", "");
        if (!email.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+")) {
            throw new IllegalArgumentException("Enter a valid email address.");
        }
        if (!phone.isEmpty() && !phone.matches("(?:0|\\+94)[1-9][0-9]{8}")) {
            throw new IllegalArgumentException("Enter a Sri Lankan phone number starting with 0 or +94.");
        }
        var account = jdbc.queryForMap("SELECT email,password FROM users WHERE id=? FOR UPDATE", resident);
        if (!email.equalsIgnoreCase((String) account.get("email"))) {
            String current = form.currentPassword();
            if (current == null || current.getBytes(StandardCharsets.UTF_8).length > 72
                    || !passwords.matches(current, (String) account.get("password"))) {
                throw new IllegalArgumentException("Enter your current password to change your email.");
            }
        }
        try {
            jdbc.update("UPDATE users SET first_name=?,last_name=?,email=?,phone=?,updated_at=now() WHERE id=?",
                    first, last, email, phone, resident);
        } catch (DuplicateKeyException failure) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This email is already in use.");
        }
        return profile(resident);
    }

    public void requireOwnedTicket(long resident, long id) {
        if (!Boolean.TRUE.equals(jdbc.queryForObject("""
                SELECT EXISTS(SELECT 1 FROM maintenance_tickets WHERE resident_id=? AND id=?)
                """, Boolean.class, resident, id))) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Ticket not found.");
        }
    }

    @Transactional
    public void changePassword(long resident, PasswordChange form) {
        String current = form.currentPassword();
        String replacement = form.newPassword();
        if (current == null || current.isEmpty() || current.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("Enter your current password.");
        }
        if (replacement == null || replacement.isBlank() || replacement.length() < 8
                || replacement.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("Use at least 8 characters and at most 72 UTF-8 bytes.");
        }
        if (current.equals(replacement)) {
            throw new IllegalArgumentException("Choose a different password.");
        }
        String stored = jdbc.queryForObject("SELECT password FROM users WHERE id=? FOR UPDATE", String.class, resident);
        if (!passwords.matches(current, stored)) {
            throw new IllegalArgumentException("Current password is incorrect.");
        }
        jdbc.update("UPDATE users SET password=?,updated_at=now() WHERE id=?", passwords.encode(replacement), resident);
    }

    public List<Map<String, Object>> feedback(long resident, long id) {
        requireOwnedTicket(resident, id);
        return jdbc.queryForList("""
                SELECT fb.id, fb.rating, fb.comment, fb.created_at AS "createdAt",
                       fb.review_id IS NOT DISTINCT FROM (
                           SELECT max(id) FROM ticket_reviews WHERE ticket_id=fb.ticket_id AND decision='APPROVED'
                       ) AS "currentRepair",
                       concat_ws(' ', u.first_name, u.last_name) AS technician
                FROM resident_repair_feedback fb JOIN users u ON u.id=fb.technician_id
                WHERE fb.ticket_id=? AND fb.resident_id=? ORDER BY fb.id DESC
                """, id, resident);
    }

    public String photoName(long resident, long id) {
        requireOwnedTicket(resident, id);
        String stored = jdbc.queryForObject("SELECT photo_path FROM maintenance_tickets WHERE id=? AND resident_id=?",
                String.class, id, resident);
        String name = stored == null ? "" : stored.replace('\\', '/');
        name = name.substring(name.lastIndexOf('/') + 1);
        if (!name.matches("[a-f0-9-]{36}\\.(jpg|png)")) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Photo is unavailable.");
        }
        return name;
    }

    public List<Map<String, Object>> comments(long resident, long id) {
        requireOwnedTicket(resident, id);
        return ticketComments(id);
    }

    public List<Map<String, Object>> technicianComments(long technician, long id) {
        requireAssignedTechnician(technician, id);
        return ticketComments(id);
    }

    private List<Map<String, Object>> ticketComments(long id) {
        return jdbc.queryForList("""
                SELECT c.id, c.message, c.created_at AS "createdAt",
                       concat_ws(' ', u.first_name, u.last_name) AS author,
                       CASE WHEN c.author_id=c.resident_id THEN 'RESIDENT' ELSE 'TECHNICIAN' END AS "authorRole"
                FROM resident_ticket_comments c JOIN users u ON u.id=c.author_id
                WHERE c.ticket_id=? ORDER BY c.id
                """, id);
    }

    @Transactional
    public void addComment(long resident, long id, String value) {
        String message = required(value, "Comment", 1000);
        requireOwnedTicket(resident, id);
        if (jdbc.update("""
                INSERT INTO resident_ticket_comments (ticket_id,resident_id,author_id,message)
                SELECT id,resident_id,resident_id,? FROM maintenance_tickets
                WHERE id=? AND resident_id=? AND archived_at IS NULL AND ticket_status <> 'CANCELLED'
                """, message, id, resident) == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Comments are unavailable for this ticket.");
        }
        notifyManager(id, "New resident comment", message);
        jdbc.update("""
                INSERT INTO notifications(user_id,ticket_id,title,message,notification_type)
                SELECT technician_id,id,'New resident comment',?,'MAINTENANCE_RESIDENT_UPDATE'
                FROM maintenance_tickets WHERE id=? AND technician_id IS NOT NULL
                """, message, id);
    }

    @Transactional
    public void reply(long technician, long id, String value) {
        String message = required(value, "Reply", 1000);
        if (jdbc.queryForList("""
                SELECT id FROM maintenance_tickets
                WHERE id=? AND technician_id=? AND archived_at IS NULL FOR UPDATE
                """, Long.class, id, technician).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Ticket not found.");
        }
        if (jdbc.update("""
                INSERT INTO resident_ticket_comments (ticket_id,resident_id,author_id,message)
                SELECT id,resident_id,technician_id,? FROM maintenance_tickets
                WHERE id=? AND technician_id=? AND archived_at IS NULL AND ticket_status <> 'CANCELLED'
                """, message, id, technician) == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Replies are unavailable for this ticket.");
        }
        jdbc.update("""
                INSERT INTO notifications(user_id,ticket_id,title,message,notification_type)
                SELECT resident_id,id,'Technician replied',?,'MAINTENANCE_TECHNICIAN_UPDATE'
                FROM maintenance_tickets WHERE id=?
                """, message, id);
    }

    private void requireAssignedTechnician(long technician, long id) {
        if (!Boolean.TRUE.equals(jdbc.queryForObject("""
                SELECT EXISTS(SELECT 1 FROM maintenance_tickets
                    WHERE id=? AND technician_id=? AND archived_at IS NULL)
                """, Boolean.class, id, technician))) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Ticket not found.");
        }
    }

    public Preferences preferences(long resident) {
        return jdbc.query("""
                SELECT language,ticket_alerts,notice_alerts FROM resident_preferences WHERE resident_id=?
                """, (row, index) -> new Preferences(row.getString(1), row.getBoolean(2), row.getBoolean(3)), resident)
                .stream().findFirst().orElse(new Preferences("en", true, true));
    }

    public Preferences savePreferences(long resident, Preferences form) {
        if (form.language() == null || !List.of("en", "si", "ta").contains(form.language())
                || form.ticketAlerts() == null || form.noticeAlerts() == null) {
            throw new IllegalArgumentException("Choose a supported language and both notification preferences.");
        }
        jdbc.update("""
                INSERT INTO resident_preferences(resident_id,language,ticket_alerts,notice_alerts) VALUES (?,?,?,?)
                ON CONFLICT (resident_id) DO UPDATE SET language=excluded.language,
                    ticket_alerts=excluded.ticket_alerts, notice_alerts=excluded.notice_alerts
                """, resident, form.language(), form.ticketAlerts(), form.noticeAlerts());
        return form;
    }

    public List<Map<String, Object>> support(long resident) {
        return jdbc.queryForList("""
                SELECT DISTINCT p.property_name AS property, concat_ws(' ', m.first_name,m.last_name) AS manager,
                       m.email, m.phone FROM resident_property rp JOIN properties p ON p.id=rp.property_id
                JOIN customer_property cp ON cp.property_id=p.id JOIN users m ON m.id=cp.manager_id
                WHERE rp.resident_id=? AND rp.application_status='APPROVED' AND m.is_active AND m.account_status='ACTIVE'
                ORDER BY property, manager
                """, resident);
    }

    @Transactional
    public void rate(long resident, long id, Feedback form) {
        if (form.rating() == null || form.rating() < 1 || form.rating() > 5) {
            throw new IllegalArgumentException("Choose a rating from 1 to 5.");
        }
        String comment = form.comment() == null ? "" : form.comment().strip();
        if (comment.length() > 1000) throw new IllegalArgumentException("Use at most 1,000 characters for feedback.");
        var ticket = completedTicket(resident, id);
        if (ticket.get("technician_id") == null) throw new IllegalArgumentException("This ticket has no assigned technician.");
        var result = jdbc.query("""
                INSERT INTO resident_repair_feedback(ticket_id,review_id,resident_id,technician_id,rating,comment,
                    professionalism,quality,punctuality,communication)
                VALUES (?, (SELECT max(id) FROM ticket_reviews WHERE ticket_id=? AND decision='APPROVED'), ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT (ticket_id, review_id) DO NOTHING RETURNING id
                """, (row, number) -> row.getLong(1), id, id, resident, ticket.get("technician_id"), form.rating(), comment,
                optionalRating(form.professionalism()), optionalRating(form.quality()),
                optionalRating(form.punctuality()), optionalRating(form.communication()));
        if (result.isEmpty()) throw new ResponseStatusException(HttpStatus.CONFLICT, "Feedback was already submitted for this repair.");
        activity.record(id, resident, "Submitted technician feedback");
        notifyManager(id, "Resident feedback received");
    }

    @Transactional
    public void reopen(long resident, long id, String value) {
        String reason = required(value, "Reason", 1000);
        var ticket = completedTicket(resident, id);
        if (!Boolean.TRUE.equals(jdbc.queryForObject("""
                SELECT EXISTS(SELECT 1 FROM resident_property rp JOIN maintenance_tickets t
                    ON t.resident_id=rp.resident_id AND t.property_id=rp.property_id AND t.unit_id=rp.unit_id
                    WHERE t.id=? AND rp.application_status='APPROVED')
                """, Boolean.class, id))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You need an approved room assignment to reopen this ticket.");
        }
        jdbc.update("""
                INSERT INTO repair_reassignment_requests(ticket_id,previous_technician_id,reason) VALUES (?,?,?)
                """, id, ticket.get("technician_id"), reason);
        jdbc.update("""
                UPDATE maintenance_tickets SET ticket_status='OPEN', technician_id=NULL, due_date=NULL,
                    rejection_reason=NULL, assignment_note=NULL, estimated_minutes=NULL, updated_at=now() WHERE id=?
                """, id);
        jdbc.update("UPDATE technician_time_slots SET ticket_id=NULL WHERE ticket_id=?", id);
        activity.record(id, resident, "Requested reassignment: " + reason);
        notifyManager(id, "Resident reports an unresolved repair");
    }

    private Map<String, Object> completedTicket(long resident, long id) {
        List<Map<String, Object>> rows = jdbc.queryForList("""
                SELECT technician_id, ticket_status, archived_at FROM maintenance_tickets
                WHERE id=? AND resident_id=? FOR UPDATE
                """, id, resident);
        if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Ticket not found.");
        var ticket = rows.get(0);
        if (ticket.get("archived_at") != null || !"COMPLETED".equals(ticket.get("ticket_status"))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This action is available on resolved, active tickets.");
        }
        return ticket;
    }

    private void notifyManager(long id, String title) {
        jdbc.update("""
                INSERT INTO notifications(user_id,ticket_id,title,message,notification_type)
                SELECT manager_id,id,?,title,'MAINTENANCE_RESIDENT_UPDATE' FROM maintenance_tickets WHERE id=?
                """, title, id);
    }

    private void notifyManager(long id, String title, String message) {
        jdbc.update("""
                INSERT INTO notifications(user_id,ticket_id,title,message,notification_type)
                SELECT manager_id,id,?,?,'MAINTENANCE_RESIDENT_UPDATE' FROM maintenance_tickets WHERE id=?
                """, title, message, id);
    }

    private String required(String value, String field, int limit) {
        String text = value == null ? "" : value.strip();
        if (text.isEmpty() || text.length() > limit) {
            throw new IllegalArgumentException(field + " is required and cannot exceed " + limit + " characters.");
        }
        return text;
    }

    public record Profile(String firstName, String lastName, String email, String phone, String currentPassword) {}
    private Integer optionalRating(Integer rating) {
        if (rating != null && (rating < 1 || rating > 5)) throw new IllegalArgumentException("Ratings must be between 1 and 5.");
        return rating;
    }

    public record Feedback(Integer rating, String comment, Integer professionalism, Integer quality,
                           Integer punctuality, Integer communication) {}
    public record Preferences(String language, Boolean ticketAlerts, Boolean noticeAlerts) {}
    public record PasswordChange(String currentPassword, String newPassword) {}
}
