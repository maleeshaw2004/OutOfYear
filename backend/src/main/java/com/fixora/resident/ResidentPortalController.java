package com.fixora.resident;

import com.fixora.entity.User;
import com.fixora.ticket.service.TicketActivityService;
import java.util.List;
import java.util.Map;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/resident")
public class ResidentPortalController {
    private final ResidentPortalService portal;
    private final TicketActivityService activity;
    private final Path photoDirectory;

    public ResidentPortalController(ResidentPortalService portal, TicketActivityService activity,
                                   @Value("${fixora.upload.ticket-dir:uploads/maintenance-tickets}") String photoDirectory) {
        this.portal = portal;
        this.activity = activity;
        this.photoDirectory = Path.of(photoDirectory);
    }

    @GetMapping("/notices")
    public List<Map<String, Object>> notices(@AuthenticationPrincipal User user) {
        return portal.notices(user.getId());
    }

    @GetMapping("/notifications")
    public List<Map<String, Object>> notifications(@AuthenticationPrincipal User user) {
        return portal.notifications(user.getId());
    }

    @PatchMapping("/notifications/{id}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void read(@AuthenticationPrincipal User user, @PathVariable long id) {
        portal.markRead(user.getId(), id);
    }

    @PatchMapping("/notifications/read-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void readAll(@AuthenticationPrincipal User user) {
        portal.markRead(user.getId(), null);
    }

    @GetMapping("/profile")
    public Map<String, Object> profile(@AuthenticationPrincipal User user) { return portal.profile(user.getId()); }

    @PutMapping("/profile")
    public Map<String, Object> update(@AuthenticationPrincipal User user, @RequestBody ResidentPortalService.Profile form) {
        return portal.updateProfile(user.getId(), form);
    }

    @GetMapping("/maintenance-tickets/{id}/activity")
    public List<TicketActivityService.Activity> activity(@AuthenticationPrincipal User user, @PathVariable long id) {
        portal.requireOwnedTicket(user.getId(), id);
        // Assignment notes and manager feedback are shown only in the relevant role's review screen.
        return activity.list(id).stream().map(entry -> entry.description().startsWith("Returned the repair:")
                ? new TicketActivityService.Activity(entry.id(), entry.actor(), "Returned the repair for changes", entry.happenedAt())
                : entry).toList();
    }

    @GetMapping("/maintenance-tickets/{id}/photo")
    public ResponseEntity<FileSystemResource> photo(@AuthenticationPrincipal User user, @PathVariable long id) {
        String name = portal.photoName(user.getId(), id);
        try {
            Path directory = photoDirectory.toRealPath();
            Path file = directory.resolve(name).toRealPath();
            if (file.getParent().equals(directory) && Files.isRegularFile(file)) {
                MediaType type = name.endsWith(".png") ? MediaType.IMAGE_PNG : MediaType.IMAGE_JPEG;
                return ResponseEntity.ok().contentType(type)
                        .header("Content-Disposition", "attachment; filename=\"" + name + "\"")
                        .header("Cache-Control", "no-store")
                        .body(new FileSystemResource(file));
            }
        } catch (IOException unavailable) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Photo is unavailable.");
        }
        throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Photo is unavailable.");
    }

    @GetMapping("/maintenance-tickets/{id}/feedback")
    public List<Map<String, Object>> feedback(@AuthenticationPrincipal User user, @PathVariable long id) {
        return portal.feedback(user.getId(), id);
    }

    @PostMapping("/maintenance-tickets/{id}/feedback")
    @ResponseStatus(HttpStatus.CREATED)
    public void rate(@AuthenticationPrincipal User user, @PathVariable long id,
                     @RequestBody ResidentPortalService.Feedback request) {
        portal.rate(user.getId(), id, request);
    }

    @PostMapping("/maintenance-tickets/{id}/reopen")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reopen(@AuthenticationPrincipal User user, @PathVariable long id, @RequestBody Reopen request) {
        portal.reopen(user.getId(), id, request.reason());
    }

    public record Reopen(String reason) {}

    @GetMapping("/maintenance-tickets/{id}/comments")
    public List<Map<String, Object>> comments(@AuthenticationPrincipal User user, @PathVariable long id) {
        return portal.comments(user.getId(), id);
    }

    @PostMapping("/maintenance-tickets/{id}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    public void addComment(@AuthenticationPrincipal User user, @PathVariable long id, @RequestBody Comment request) {
        portal.addComment(user.getId(), id, request.message());
    }

    public record Comment(String message) {}

    @GetMapping("/profile/preferences")
    public ResidentPortalService.Preferences preferences(@AuthenticationPrincipal User user) {
        return portal.preferences(user.getId());
    }

    @PutMapping("/profile/preferences")
    public ResidentPortalService.Preferences savePreferences(@AuthenticationPrincipal User user,
            @RequestBody ResidentPortalService.Preferences request) {
        return portal.savePreferences(user.getId(), request);
    }

    @GetMapping("/support")
    public List<Map<String, Object>> support(@AuthenticationPrincipal User user) {
        return portal.support(user.getId());
    }

    @PutMapping("/profile/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@AuthenticationPrincipal User user, @RequestBody ResidentPortalService.PasswordChange request) {
        portal.changePassword(user.getId(), request);
    }
}
