package com.fixora.technician;

import com.fixora.entity.User;
import com.fixora.ticket.service.TicketActivityService;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class TechnicianWorkspaceController {
    private static final ZoneId COLOMBO = ZoneId.of("Asia/Colombo");
    private static final List<String> HOLD_REASONS = List.of("Parts shortage", "Access unavailable", "Approval pending",
            "External supplier", "Tools unavailable", "Safety issue", "Other reason");
    private final JdbcTemplate db;
    private final TicketActivityService activity;

    public TechnicianWorkspaceController(JdbcTemplate db, TicketActivityService activity) {
        this.db = db;
        this.activity = activity;
    }

    @GetMapping("/api/technician/workspace/profile")
    public Map<String, Object> profile(@AuthenticationPrincipal User user) {
        var profile = db.queryForMap("""
                SELECT u.first_name AS "firstName",u.last_name AS "lastName",u.email,u.username,
                       coalesce(u.phone,'') AS phone,tp.specialization,tp.qualification,
                       tp.experience_years AS "experienceYears",coalesce(tp.available,false) AS available
                FROM users u LEFT JOIN technician_profiles tp ON tp.user_id=u.id WHERE u.id=?
                """, user.getId());
        profile.put("properties", db.queryForList("""
                SELECT p.id,p.property_name AS name FROM technician_property_assignments a
                JOIN properties p ON p.id=a.property_id
                WHERE a.technician_id=? AND a.assignment_status='ACCEPTED' ORDER BY p.property_name
                """, user.getId()));
        return profile;
    }

    @PutMapping("/api/technician/workspace/profile")
    public Map<String, Object> saveProfile(@AuthenticationPrincipal User user, @RequestBody Profile form) {
        String phone = form.phone() == null ? "" : form.phone().strip().replaceAll("[ ()-]", "");
        if (!phone.isEmpty() && !phone.matches("(?:0|\\+94)[1-9][0-9]{8}")) {
            throw new IllegalArgumentException("Enter a Sri Lankan phone number starting with 0 or +94.");
        }
        db.update("UPDATE users SET first_name=?,last_name=?,phone=?,updated_at=now() WHERE id=?",
                required(form.firstName(), "First name", 100), required(form.lastName(), "Last name", 100), phone, user.getId());
        return profile(user);
    }

    @GetMapping("/api/technician/workspace/performance")
    public Map<String, Object> performance(@AuthenticationPrincipal User user) {
        long technician = user.getId();
        var totals = db.queryForMap("""
                SELECT count(*) AS assigned, count(*) FILTER (WHERE ticket_status='COMPLETED') AS completed
                FROM maintenance_tickets WHERE technician_id=? AND archived_at IS NULL
                """, technician);
        totals.putAll(db.queryForMap("""
                SELECT count(*) AS submitted, count(*) FILTER (WHERE decision='APPROVED') AS approved
                FROM ticket_reviews WHERE technician_id=? AND decision IS NOT NULL
                """, technician));
        totals.putAll(db.queryForMap("""
                SELECT round(avg(rating),1) AS rating,count(*) AS ratings FROM resident_repair_feedback WHERE technician_id=?
                """, technician));
        totals.put("skills", db.queryForList("SELECT skill FROM technician_skills WHERE technician_id=? ORDER BY skill",
                String.class, technician));
        totals.put("feedback", db.queryForList("""
                SELECT id,rating,comment,created_at AS "createdAt" FROM resident_repair_feedback
                WHERE technician_id=? ORDER BY id DESC LIMIT 5
                """, technician));
        return totals;
    }

    @GetMapping("/api/technician/workspace/notifications")
    public List<Map<String, Object>> notifications(@AuthenticationPrincipal User user) {
        return db.queryForList("""
                SELECT n.id,n.title,n.message,n.is_read AS read,n.created_at AS "createdAt",t.id AS "ticketId"
                FROM notifications n LEFT JOIN maintenance_tickets t ON t.id=n.ticket_id AND t.technician_id=n.user_id AND t.archived_at IS NULL
                WHERE n.user_id=? ORDER BY n.id DESC
                """, user.getId());
    }

    @PatchMapping("/api/technician/workspace/notifications/{id}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void read(@AuthenticationPrincipal User user, @PathVariable long id) {
        if (db.update("UPDATE notifications SET is_read=true WHERE id=? AND user_id=?", id, user.getId()) == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found.");
        }
    }

    @GetMapping("/api/technician/workspace/leave")
    public List<Map<String, Object>> leave(@AuthenticationPrincipal User user) {
        return listLeave("r.technician_id", user.getId());
    }

    @GetMapping("/api/manager/technician-leave")
    public List<Map<String, Object>> managerLeave(@AuthenticationPrincipal User user) {
        return listLeave("r.manager_id", user.getId());
    }

    private List<Map<String, Object>> listLeave(String field, long id) {
        return db.queryForList("""
                SELECT r.id,r.kind,r.starts_on AS "startsOn",r.ends_on AS "endsOn",r.reason,r.status,
                       r.document IS NOT NULL AS "hasDocument",
                       p.property_name AS property,concat_ws(' ',u.first_name,u.last_name) AS technician
                FROM technician_leave_requests r JOIN properties p ON p.id=r.property_id
                JOIN users u ON u.id=r.technician_id WHERE
                """ + field + """
                =? AND EXISTS (SELECT 1 FROM customer_property cp
                  WHERE cp.manager_id=r.manager_id AND cp.property_id=r.property_id) ORDER BY r.id DESC
                """, id);
    }

    @PostMapping("/api/technician/workspace/leave")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Map<String, Long> requestLeave(@AuthenticationPrincipal User user, @RequestBody Leave form) {
        LocalDate today = LocalDate.now(COLOMBO);
        if (form.startsOn() == null || form.endsOn() == null || form.startsOn().isBefore(today)
                || form.endsOn().isBefore(form.startsOn()) || form.endsOn().isAfter(today.plusYears(1))) {
            throw new IllegalArgumentException("Choose a valid leave period within the next year in Sri Lanka.");
        }
        if (form.kind() == null || !List.of("SICK","PERSONAL","RELIGIOUS","OTHER").contains(form.kind()) || form.propertyId() == null) {
            throw new IllegalArgumentException("Choose a leave type and an assigned property.");
        }
        String reason = required(form.reason(), "Reason", 1000);
        db.queryForObject("SELECT id FROM users WHERE id=? FOR UPDATE", Long.class, user.getId());
        if (Boolean.TRUE.equals(db.queryForObject("""
                SELECT EXISTS(SELECT 1 FROM technician_leave_requests WHERE technician_id=? AND status IN ('PENDING','APPROVED')
                    AND starts_on<=? AND ends_on>=?)
                """, Boolean.class, user.getId(), form.endsOn(), form.startsOn()))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This period overlaps an existing request.");
        }
        var ids = db.queryForList("""
                INSERT INTO technician_leave_requests(technician_id,property_id,manager_id,kind,starts_on,ends_on,reason)
                SELECT technician_id,property_id,manager_id,?,?,?,? FROM technician_property_assignments
                WHERE technician_id=? AND property_id=? AND assignment_status='ACCEPTED' RETURNING id
                """, Long.class, form.kind(), form.startsOn(), form.endsOn(), reason, user.getId(), form.propertyId());
        if (ids.isEmpty()) throw new IllegalArgumentException("Choose a property where you have accepted the assignment.");
        db.update("""
                INSERT INTO notifications(user_id,title,message,notification_type)
                SELECT manager_id,'Technician leave requested','Review the dates in Technician leave.','TECHNICIAN_LEAVE'
                FROM technician_leave_requests WHERE id=?
                """, ids.get(0));
        return Map.of("id", ids.get(0));
    }

    @PatchMapping("/api/manager/technician-leave/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void decideLeave(@AuthenticationPrincipal User user, @PathVariable long id, @RequestBody Decision form) {
        if (!"APPROVED".equals(form.status()) && !"REJECTED".equals(form.status())) {
            throw new IllegalArgumentException("Choose approve or reject.");
        }
        int changed = db.update("""
                UPDATE technician_leave_requests r SET status=? WHERE id=? AND manager_id=? AND status='PENDING'
                AND EXISTS (SELECT 1 FROM customer_property cp WHERE cp.manager_id=r.manager_id AND cp.property_id=r.property_id)
                """, form.status(), id, user.getId());
        if (changed == 0) throw new ResponseStatusException(HttpStatus.CONFLICT, "This leave request is no longer available.");
        db.update("""
                INSERT INTO notifications(user_id,title,message,notification_type)
                SELECT technician_id,'Leave request updated',concat('Decision: ',lower(status)), 'TECHNICIAN_LEAVE'
                FROM technician_leave_requests WHERE id=?
                """, id);
    }

    @PutMapping("/api/technician/maintenance-tickets/{id}/hold")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void hold(@AuthenticationPrincipal User user, @PathVariable long id, @RequestBody Hold form) {
        if (form.reason() == null || !HOLD_REASONS.contains(form.reason())) throw new IllegalArgumentException("Choose a hold reason.");
        String notes = form.notes() == null ? "" : form.notes().strip();
        if (notes.length() > 1000 || ("Other reason".equals(form.reason()) && notes.isEmpty())) {
            throw new IllegalArgumentException("Explain other reasons and keep notes under 1,000 characters.");
        }
        int changed = db.update("""
                UPDATE maintenance_tickets SET ticket_status='ON_HOLD',hold_reason=?,hold_notes=?,held_at=now(),updated_at=now()
                WHERE id=? AND technician_id=? AND ticket_status IN ('ASSIGNED','IN_PROGRESS') AND archived_at IS NULL
                """, form.reason(), notes, id, user.getId());
        if (changed == 0) throw new ResponseStatusException(HttpStatus.CONFLICT, "This job cannot be put on hold.");
        updateParties(id, user.getId(), "Job put on hold: " + form.reason());
    }

    @DeleteMapping("/api/technician/maintenance-tickets/{id}/hold")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void resume(@AuthenticationPrincipal User user, @PathVariable long id) {
        if (db.update("""
                UPDATE maintenance_tickets SET ticket_status='IN_PROGRESS',hold_reason=NULL,hold_notes=NULL,held_at=NULL,updated_at=now()
                WHERE id=? AND technician_id=? AND ticket_status='ON_HOLD' AND archived_at IS NULL
                """, id, user.getId()) == 0) throw new ResponseStatusException(HttpStatus.CONFLICT, "This job is no longer on hold.");
        updateParties(id, user.getId(), "Technician resumed work");
    }

    @GetMapping("/api/technician/maintenance-tickets/{id}/hold")
    public Map<String, Object> holdDetails(@AuthenticationPrincipal User user, @PathVariable long id) {
        return db.queryForList("""
                SELECT hold_reason AS reason,hold_notes AS notes,held_at AS "heldAt" FROM maintenance_tickets
                WHERE id=? AND technician_id=? AND ticket_status='ON_HOLD' AND archived_at IS NULL
                """, id, user.getId()).stream().findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No active hold found."));
    }

    private void updateParties(long id, long technician, String message) {
        activity.record(id, technician, message);
        db.update("""
                INSERT INTO notifications(user_id,ticket_id,title,message,notification_type)
                SELECT recipient,id,?,title,'MAINTENANCE_TECHNICIAN_UPDATE' FROM maintenance_tickets
                CROSS JOIN LATERAL (SELECT manager_id AS recipient UNION SELECT resident_id) parties WHERE id=?
                """, message, id);
    }

    @GetMapping("/api/manager/repair-reassignments")
    public List<Map<String, Object>> reassignments(@AuthenticationPrincipal User user) {
        return db.queryForList("""
                SELECT r.id,t.id AS "ticketId",t.title,r.reason,r.requested_at AS "requestedAt",
                       concat_ws(' ',u.first_name,u.last_name) AS "previousTechnician"
                FROM repair_reassignment_requests r JOIN maintenance_tickets t ON t.id=r.ticket_id
                LEFT JOIN users u ON u.id=r.previous_technician_id
                JOIN customer_property cp ON cp.property_id=t.property_id AND cp.manager_id=t.manager_id
                WHERE t.manager_id=? AND r.assigned_at IS NULL AND t.ticket_status='OPEN' AND t.archived_at IS NULL
                ORDER BY r.id DESC
                """, user.getId());
    }

    private String required(String value, String label, int limit) {
        String text = value == null ? "" : value.strip();
        if (text.isEmpty() || text.length() > limit) throw new IllegalArgumentException(label + " is required and must be at most " + limit + " characters.");
        return text;
    }

    public record Profile(String firstName, String lastName, String phone) {}
    public record Leave(Long propertyId, String kind, LocalDate startsOn, LocalDate endsOn, String reason) {}
    public record Decision(String status) {}
    public record Hold(String reason, String notes) {}
}
