package com.fixora.ticket.controller;

import com.fixora.entity.User;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class TicketEvidenceController {
    private final JdbcTemplate db;
    private static final int MAX_BYTES = 5 * 1024 * 1024;

    public TicketEvidenceController(JdbcTemplate db) {
        this.db = db;
    }

    @GetMapping("/{role:technician|manager|resident}/maintenance-tickets/{ticket}/evidence")
    public List<Map<String, Object>> evidence(@AuthenticationPrincipal User user, @PathVariable String role, @PathVariable long ticket) {
        authorize(user, role, ticket, false);
        return db.queryForList("""
                SELECT id,source,created_at AS "createdAt" FROM ticket_evidence
                WHERE ticket_id=? AND (? <> 'resident' OR source='RESIDENT') ORDER BY id
                """, ticket, role);
    }

    @PostMapping(value="/{role:technician|resident}/maintenance-tickets/{ticket}/evidence", consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public void upload(@AuthenticationPrincipal User user, @PathVariable String role, @PathVariable long ticket,
                       @RequestParam MultipartFile photo) throws IOException {
        authorize(user, role, ticket, true);
        if (photo.isEmpty() || photo.getSize() > MAX_BYTES) throw new IllegalArgumentException("Choose a photo up to 5 MB.");
        byte[] bytes = photo.getBytes();
        String type = imageType(bytes);
        int count = db.queryForObject("SELECT count(*) FROM ticket_evidence WHERE ticket_id=? AND source=?", Integer.class,
                ticket, role.toUpperCase(java.util.Locale.ROOT));
        if (count >= 4) throw new ResponseStatusException(HttpStatus.CONFLICT, "Only four photos per role can be attached to this ticket.");
        db.update("INSERT INTO ticket_evidence(ticket_id,author_id,source,content_type,content) VALUES (?,?,?,?,?)",
                ticket, user.getId(), role.toUpperCase(java.util.Locale.ROOT), type, bytes);
    }

    @GetMapping("/{role:technician|manager|resident}/maintenance-tickets/{ticket}/evidence/{id}")
    public ResponseEntity<byte[]> download(@AuthenticationPrincipal User user, @PathVariable String role,
                                           @PathVariable long ticket, @PathVariable long id) {
        authorize(user, role, ticket, false);
        return db.query("""
                SELECT content_type,content FROM ticket_evidence
                WHERE id=? AND ticket_id=? AND (? <> 'resident' OR source='RESIDENT')
                """, (row, index) -> {
                    String type = row.getString("content_type");
                    return ResponseEntity.ok().contentType(MediaType.parseMediaType(type))
                            .header("Cache-Control", "no-store")
                            .header("Content-Disposition", "attachment; filename=evidence-" + id + (type.endsWith("png") ? ".png" : ".jpg"))
                            .body(row.getBytes("content"));
                }, id, ticket, role).stream().findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Photo not found."));
    }

    private void authorize(User user, String role, long ticket, boolean writing) {
        String access = switch (role) {
            case "technician" -> "t.technician_id=?";
            case "resident" -> "t.resident_id=?";
            case "manager" -> """
                    t.manager_id=? AND EXISTS (SELECT 1 FROM customer_property cp
                        WHERE cp.property_id=t.property_id AND cp.manager_id=t.manager_id)
                    """;
            default -> throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        };
        var states = db.queryForList(
                "SELECT t.ticket_status FROM maintenance_tickets t WHERE t.id=? AND t.archived_at IS NULL AND "
                + access + (writing ? " FOR UPDATE" : ""), String.class, ticket, user.getId());
        if (states.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Ticket not found.");
        if (writing && !(role.equals("resident") ? states.get(0).equals("COMPLETED")
                : List.of("ASSIGNED", "IN_PROGRESS", "ON_HOLD").contains(states.get(0)))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Photos cannot be added at this stage.");
        }
    }

    private String imageType(byte[] bytes) {
        if (bytes.length >= 8 && (bytes[0] & 255) == 137 && bytes[1] == 'P' && bytes[2] == 'N' && bytes[3] == 'G'
                && bytes[4] == 13 && bytes[5] == 10 && bytes[6] == 26 && bytes[7] == 10) return "image/png";
        if (bytes.length >= 3 && (bytes[0] & 255) == 255 && (bytes[1] & 255) == 216 && (bytes[2] & 255) == 255) return "image/jpeg";
        throw new IllegalArgumentException("Choose a JPEG or PNG photo.");
    }
}
