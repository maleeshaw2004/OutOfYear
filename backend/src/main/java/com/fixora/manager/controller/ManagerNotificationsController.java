package com.fixora.manager.controller;

import com.fixora.entity.User;
import com.fixora.manager.service.ManagerNotificationsService;
import java.util.Map;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/manager/notifications")
public class ManagerNotificationsController {
    private final ManagerNotificationsService notifications;

    public ManagerNotificationsController(ManagerNotificationsService notifications) {
        this.notifications = notifications;
    }

    @GetMapping
    public ResponseEntity<?> list(Authentication auth) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(notifications.list(manager.getId()));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<?> unread(Authentication auth) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(Map.of("unread", notifications.unreadCount(manager.getId())));
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<?> read(Authentication auth, @PathVariable long id) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        if (!notifications.markRead(manager.getId(), id)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Notification not found."));
        }
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/read-all")
    public ResponseEntity<?> readAll(Authentication auth) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        notifications.markAllRead(manager.getId());
        return ResponseEntity.noContent().build();
    }

    private User activeManager(Authentication auth) {
        if (auth == null || !auth.isAuthenticated() || !(auth.getPrincipal() instanceof User user)) return null;
        boolean manager = auth.getAuthorities().stream()
                .anyMatch(role -> "ROLE_PROPERTY_MANAGER".equals(role.getAuthority()));
        return manager && user.isActive() && "ACTIVE".equals(user.getAccountStatus()) ? user : null;
    }
}
