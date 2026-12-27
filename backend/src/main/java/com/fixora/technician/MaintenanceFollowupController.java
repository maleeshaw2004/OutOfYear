package com.fixora.technician;

import com.fixora.entity.User;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class MaintenanceFollowupController {
    private final JdbcTemplate db;

    public MaintenanceFollowupController(JdbcTemplate db) { this.db = db; }

    @PostMapping(value="/technician/workspace/leave/{id}/document", consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void upload(@AuthenticationPrincipal User user, @PathVariable long id, @RequestParam MultipartFile document) throws IOException {
        if (document.isEmpty() || document.getSize() > 5 * 1024 * 1024) throw new IllegalArgumentException("Choose a document up to 5 MB.");
        byte[] data = document.getBytes();
        String type = documentType(data);
        if (db.update("""
                UPDATE technician_leave_requests SET document=?,document_type=?
                WHERE id=? AND technician_id=? AND status='PENDING'
                """, data, type, id, user.getId()) == 0) throw new ResponseStatusException(HttpStatus.CONFLICT, "This request is no longer open for uploads.");
    }

    @GetMapping("/{role:technician|manager}/technician-leave/{id}/document")
    public ResponseEntity<byte[]> download(@AuthenticationPrincipal User user, @PathVariable String role, @PathVariable long id) {
        String scope = role.equals("technician") ? "r.technician_id=?" : """
                r.manager_id=? AND EXISTS (SELECT 1 FROM customer_property cp
                WHERE cp.manager_id=r.manager_id AND cp.property_id=r.property_id)
                """;
        return db.query("SELECT document,document_type FROM technician_leave_requests r WHERE id=? AND document IS NOT NULL AND " + scope,
                (row, index) -> {
                    String type = row.getString("document_type");
                    String extension = switch (type) { case "application/pdf" -> "pdf"; case "image/png" -> "png"; default -> "jpg"; };
                    return ResponseEntity.ok().contentType(MediaType.parseMediaType(type))
                            .header("Cache-Control", "no-store").header("Content-Disposition", "attachment; filename=leave-document." + extension)
                            .body(row.getBytes("document"));
                }, id, user.getId()).stream().findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found."));
    }

    @GetMapping("/{role:technician|manager}/maintenance-tickets/{id}/parts")
    public List<Map<String,Object>> parts(@AuthenticationPrincipal User user, @PathVariable String role, @PathVariable long id) {
        return db.queryForList("""
                SELECT p.id,p.part,p.quantity,p.notes,p.status FROM ticket_parts_requests p
                JOIN maintenance_tickets t ON t.id=p.ticket_id WHERE t.id=? AND t.archived_at IS NULL AND
                """ + ticketScope(role), id, user.getId());
    }

    @PostMapping("/technician/maintenance-tickets/{id}/parts")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public void request(@AuthenticationPrincipal User user, @PathVariable long id, @RequestBody Part form) {
        String part = form.part() == null ? "" : form.part().strip();
        String notes = form.notes() == null ? "" : form.notes().strip();
        if (part.isEmpty() || part.length()>150 || notes.length()>1000 || form.quantity()==null
                || form.quantity()<1 || form.quantity()>999) throw new IllegalArgumentException("Enter a part and quantity between 1 and 999.");
        if (db.update("""
                INSERT INTO ticket_parts_requests(ticket_id,technician_id,part,quantity,notes)
                SELECT id,technician_id,?,?,? FROM maintenance_tickets
                WHERE id=? AND technician_id=? AND archived_at IS NULL AND ticket_status IN ('ASSIGNED','IN_PROGRESS','ON_HOLD')
                FOR UPDATE
                """, part, form.quantity(), notes, id, user.getId()) == 0) throw new ResponseStatusException(HttpStatus.CONFLICT, "This job cannot request parts.");
        db.update("""
                INSERT INTO notifications(user_id,ticket_id,title,message,notification_type)
                SELECT manager_id,id,'Parts requested',?,'MAINTENANCE_PARTS' FROM maintenance_tickets WHERE id=?
                """, part, id);
    }

    @PatchMapping("/manager/maintenance-tickets/{id}/parts/{partId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void decide(@AuthenticationPrincipal User user, @PathVariable long id, @PathVariable long partId, @RequestBody Decision form) {
        if (!"APPROVED".equals(form.status()) && !"REJECTED".equals(form.status())) throw new IllegalArgumentException("Choose approve or reject.");
        if (db.update("""
                UPDATE ticket_parts_requests p SET status=? FROM maintenance_tickets t
                WHERE p.ticket_id=t.id AND t.id=? AND p.id=? AND p.status='PENDING' AND t.archived_at IS NULL AND
                """ + ticketScope("manager"), form.status(), id, partId, user.getId()) == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The request is no longer available.");
        }
        db.update("""
                INSERT INTO notifications(user_id,ticket_id,title,message,notification_type)
                SELECT technician_id,ticket_id,'Parts request updated',concat(part, ' · ', lower(status)),'MAINTENANCE_PARTS'
                FROM ticket_parts_requests WHERE id=?
                """, partId);
    }

    private String ticketScope(String role) {
        return role.equals("technician") ? "t.technician_id=?" : """
                t.manager_id=? AND EXISTS(SELECT 1 FROM customer_property cp WHERE cp.manager_id=t.manager_id AND cp.property_id=t.property_id)
                """;
    }

    private String documentType(byte[] data) {
        if (data.length >= 5 && data[0]=='%' && data[1]=='P' && data[2]=='D' && data[3]=='F' && data[4]=='-') return "application/pdf";
        if (data.length >= 8 && (data[0]&255)==137 && data[1]=='P' && data[2]=='N' && data[3]=='G'
                && data[4]==13 && data[5]==10 && data[6]==26 && data[7]==10) return "image/png";
        if (data.length >= 3 && (data[0]&255)==255 && (data[1]&255)==216 && (data[2]&255)==255) return "image/jpeg";
        throw new IllegalArgumentException("Choose a PDF, JPEG or PNG.");
    }

    public record Part(String part, Integer quantity, String notes) {}
    public record Decision(String status) {}
}
