package com.fixora.manager.controller;

import com.fixora.entity.User;
import com.fixora.manager.service.ManagerEventsService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/manager/events")
public class ManagerEventsController {
    private final ManagerEventsService events;

    public ManagerEventsController(ManagerEventsService events) {
        this.events = events;
    }

    @GetMapping
    public ResponseEntity<?> list(Authentication auth) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.ok(events.list(manager.getId()));
    }

    @GetMapping("/areas")
    public ResponseEntity<?> areas(Authentication auth) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.ok(events.areas(manager.getId()));
    }

    @PostMapping
    public ResponseEntity<?> publish(Authentication auth, @RequestBody ManagerEventsService.EventRequest request) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.status(HttpStatus.CREATED).body(events.publish(manager.getId(), request));
    }

    @PatchMapping("/{id}/complete")
    public ResponseEntity<?> complete(Authentication auth, @PathVariable long id) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        events.complete(manager.getId(), id);
        return ResponseEntity.noContent().build();
    }

    private User activeManager(Authentication auth) {
        if (auth == null || !auth.isAuthenticated() || !(auth.getPrincipal() instanceof User user)) return null;
        boolean manager = auth.getAuthorities().stream()
                .anyMatch(role -> "ROLE_PROPERTY_MANAGER".equals(role.getAuthority()));
        return manager && user.isActive() && "ACTIVE".equals(user.getAccountStatus()) ? user : null;
    }
}
