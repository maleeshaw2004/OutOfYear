package com.fixora.manager.controller;

import com.fixora.entity.User;
import com.fixora.manager.service.ManagerSettingsService;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/manager/settings")
public class ManagerSettingsController {
    private final ManagerSettingsService settings;

    public ManagerSettingsController(ManagerSettingsService settings) {
        this.settings = settings;
    }

    @GetMapping
    public ResponseEntity<?> read(Authentication auth) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(settings.read(manager));
    }

    @PutMapping
    public ResponseEntity<?> save(Authentication auth, @RequestBody ManagerSettingsService.SettingsRequest request) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(settings.save(manager.getId(), request));
    }

    private User activeManager(Authentication auth) {
        if (auth == null || !auth.isAuthenticated() || !(auth.getPrincipal() instanceof User user)) return null;
        boolean manager = auth.getAuthorities().stream()
                .anyMatch(role -> "ROLE_PROPERTY_MANAGER".equals(role.getAuthority()));
        return manager && user.isActive() && "ACTIVE".equals(user.getAccountStatus()) ? user : null;
    }
}
