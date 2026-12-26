package com.fixora.manager.controller;

import com.fixora.entity.User;
import com.fixora.manager.service.ManagerWorklistService;
import java.time.LocalDate;
import java.time.LocalTime;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/manager/worklist")
public class ManagerWorklistController {
    private final ManagerWorklistService worklist;

    public ManagerWorklistController(ManagerWorklistService worklist) {
        this.worklist = worklist;
    }

    @GetMapping
    public ResponseEntity<?> read(Authentication auth, @RequestParam LocalDate start, @RequestParam LocalDate end) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.ok(worklist.read(manager.getId(), start, end));
    }

    @PostMapping("/slots")
    public ResponseEntity<?> addSlot(Authentication auth, @RequestBody SlotRequest request) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        worklist.addSlot(manager.getId(), request.assignmentId(), request.date(), request.start(), request.end());
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @PostMapping("/book")
    public ResponseEntity<?> book(Authentication auth, @RequestBody BookingRequest request) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        worklist.book(manager, request.ticketId(), request.slotId());
        return ResponseEntity.noContent().build();
    }

    private User activeManager(Authentication auth) {
        if (auth == null || !auth.isAuthenticated() || !(auth.getPrincipal() instanceof User user)) return null;
        boolean manager = auth.getAuthorities().stream()
                .anyMatch(role -> "ROLE_PROPERTY_MANAGER".equals(role.getAuthority()));
        return manager && user.isActive() && "ACTIVE".equals(user.getAccountStatus()) ? user : null;
    }

    public record SlotRequest(long assignmentId, LocalDate date, LocalTime start, LocalTime end) {}
    public record BookingRequest(long ticketId, long slotId) {}
}
