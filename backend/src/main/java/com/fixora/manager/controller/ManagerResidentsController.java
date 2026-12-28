package com.fixora.manager.controller;

import com.fixora.entity.User;
import com.fixora.manager.service.ManagerResidentsService;
import com.fixora.manager.service.ManagerResidentsService.AddResident;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/manager/residents")
public class ManagerResidentsController {
    private final ManagerResidentsService residents;

    public ManagerResidentsController(ManagerResidentsService residents) {
        this.residents = residents;
    }

    @GetMapping
    public ResponseEntity<?> list(Authentication auth) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(residents.list(manager.getId()));
    }

    @GetMapping("/rooms")
    public ResponseEntity<?> rooms(Authentication auth) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(residents.rooms(manager.getId()));
    }

    @PostMapping
    public ResponseEntity<?> add(Authentication auth, @RequestBody AddResident request) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.status(HttpStatus.CREATED).body(residents.add(manager.getId(), request));
    }

    @PatchMapping("/{id}/move-out")
    public ResponseEntity<?> moveOut(Authentication auth, @PathVariable long id) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        residents.moveOut(manager.getId(), id);
        return ResponseEntity.noContent().build();
    }

    private User activeManager(Authentication auth) {
        if (auth == null || !auth.isAuthenticated() || !(auth.getPrincipal() instanceof User user)) return null;
        boolean manager = auth.getAuthorities().stream()
                .anyMatch(role -> "ROLE_PROPERTY_MANAGER".equals(role.getAuthority()));
        return manager && user.isActive() && "ACTIVE".equals(user.getAccountStatus()) ? user : null;
    }
}
