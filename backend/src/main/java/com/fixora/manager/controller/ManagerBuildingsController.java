package com.fixora.manager.controller;

import com.fixora.entity.User;
import com.fixora.manager.service.ManagerBuildingsService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/manager/buildings")
public class ManagerBuildingsController {
    private final ManagerBuildingsService buildings;

    public ManagerBuildingsController(ManagerBuildingsService buildings) {
        this.buildings = buildings;
    }

    @GetMapping
    public ResponseEntity<?> list(Authentication auth) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.ok(buildings.list(manager.getId()));
    }

    @PostMapping
    public ResponseEntity<?> add(Authentication auth, @RequestBody ManagerBuildingsService.BlockRequest request) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.status(HttpStatus.CREATED).body(buildings.add(manager.getId(), request));
    }

    private User activeManager(Authentication auth) {
        if (auth == null || !auth.isAuthenticated() || !(auth.getPrincipal() instanceof User user)) return null;
        boolean manager = auth.getAuthorities().stream()
                .anyMatch(role -> "ROLE_PROPERTY_MANAGER".equals(role.getAuthority()));
        return manager && user.isActive() && "ACTIVE".equals(user.getAccountStatus()) ? user : null;
    }
}
