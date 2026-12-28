package com.fixora.ticket.controller;

import com.fixora.entity.User;
import com.fixora.ticket.service.TicketActivityService;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class TicketReviewController {
    private final JdbcTemplate jdbc;
    private final TicketActivityService activity;

    public TicketReviewController(JdbcTemplate jdbc, TicketActivityService activity) {
        this.jdbc = jdbc;
        this.activity = activity;
    }

    @PostMapping("/api/technician/maintenance-tickets/{id}/review")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public void submit(@AuthenticationPrincipal User user, @PathVariable long id, @RequestBody ReviewForm form) {
        String notes = notes(form.notes());
        if (notes.isEmpty()) throw new IllegalArgumentException("Describe the work completed before submitting.");
        int changed = jdbc.update("""
                UPDATE maintenance_tickets SET ticket_status='PENDING_REVIEW', updated_at=now()
                WHERE id=? AND technician_id=? AND ticket_status='IN_PROGRESS' AND archived_at IS NULL
                """, id, user.getId());
        if (changed != 1) throw new ResponseStatusException(HttpStatus.CONFLICT, "This ticket is no longer available for review submission.");
        jdbc.update("INSERT INTO ticket_reviews(ticket_id, technician_id, work_notes) VALUES (?, ?, ?)", id, user.getId(), notes);
        activity.record(id, user.getId(), "Submitted repair for manager review");
        jdbc.update("""
                INSERT INTO notifications(user_id,ticket_id,title,message,notification_type)
                SELECT manager_id,id,'Repair ready for review',title,'MAINTENANCE_REVIEW' FROM maintenance_tickets WHERE id=?
                """, id);
    }

    @GetMapping("/api/manager/maintenance-tickets/{id}/reviews")
    public List<Map<String, Object>> list(@AuthenticationPrincipal User user, @PathVariable long id) {
        return jdbc.queryForList("""
                SELECT r.id,r.work_notes AS "workNotes",r.submitted_at AS "submittedAt",
                       r.decision,r.manager_notes AS "managerNotes"
                FROM ticket_reviews r JOIN maintenance_tickets t ON t.id=r.ticket_id
                JOIN customer_property cp ON cp.property_id=t.property_id AND cp.manager_id=t.manager_id
                WHERE t.id=? AND t.manager_id=? AND t.archived_at IS NULL ORDER BY r.id DESC
                """, id, user.getId());
    }

    @GetMapping("/api/technician/maintenance-tickets/{id}/reviews")
    public List<Map<String, Object>> technicianReviews(@AuthenticationPrincipal User user, @PathVariable long id) {
        return jdbc.queryForList("""
                SELECT r.id,r.decision,r.manager_notes AS "managerNotes"
                FROM ticket_reviews r JOIN maintenance_tickets t ON t.id=r.ticket_id
                WHERE t.id=? AND t.technician_id=? AND r.technician_id=? AND t.archived_at IS NULL
                ORDER BY r.id DESC LIMIT 1
                """, id, user.getId(), user.getId());
    }

    @PatchMapping("/api/manager/maintenance-tickets/{id}/reviews/{reviewId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void decide(@AuthenticationPrincipal User user, @PathVariable long id, @PathVariable long reviewId,
                       @RequestBody ReviewForm form) {
        String notes = notes(form.notes());
        boolean approved = "APPROVED".equals(form.decision());
        if (!approved && (!"RETURNED".equals(form.decision()) || notes.isEmpty())) {
            throw new IllegalArgumentException("Choose Approve or provide notes before returning the repair.");
        }
        int changed = jdbc.update("""
                UPDATE maintenance_tickets t SET ticket_status=?, updated_at=now()
                WHERE t.id=? AND t.manager_id=? AND t.ticket_status='PENDING_REVIEW' AND t.archived_at IS NULL
                  AND EXISTS (SELECT 1 FROM customer_property cp WHERE cp.manager_id=t.manager_id AND cp.property_id=t.property_id)
                  AND EXISTS (SELECT 1 FROM ticket_reviews r WHERE r.id=? AND r.ticket_id=t.id AND r.decision IS NULL)
                """, approved ? "COMPLETED" : "IN_PROGRESS", id, user.getId(), reviewId);
        if (changed != 1) throw new ResponseStatusException(HttpStatus.CONFLICT, "This review is no longer available.");
        jdbc.update("UPDATE ticket_reviews SET decision=?, manager_notes=?, reviewed_at=now() WHERE id=?",
                form.decision(), notes, reviewId);
        String message = approved ? "Approved the repair" : "Returned the repair: " + notes;
        activity.record(id, user.getId(), message);
        jdbc.update("""
                INSERT INTO notifications(user_id,ticket_id,title,message,notification_type)
                SELECT technician_id,id,?,title,'MAINTENANCE_REVIEW' FROM maintenance_tickets WHERE id=?
                """, message.length() > 150 ? "Repair returned for changes" : message, id);
        if (approved) {
            jdbc.update("""
                    INSERT INTO notifications(user_id,ticket_id,title,message,notification_type)
                    SELECT resident_id,id,'Repair approved',title,'MAINTENANCE_REVIEW' FROM maintenance_tickets WHERE id=?
                    """, id);
        }
    }

    private String notes(String value) {
        String text = value == null ? "" : value.strip();
        if (text.length() > 2000) throw new IllegalArgumentException("Review notes may have at most 2,000 characters.");
        return text;
    }

    public record ReviewForm(String notes, String decision) {}
}
