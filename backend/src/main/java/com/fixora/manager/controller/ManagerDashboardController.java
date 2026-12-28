package com.fixora.manager.controller;

import com.fixora.entity.User;
import com.fixora.manager.service.ManagerDashboardService;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ManagerDashboardController {
    private final ManagerDashboardService dashboardService;

    public ManagerDashboardController(ManagerDashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping(value = "/api/manager/dashboard", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> getDashboard(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()
                || !(authentication.getPrincipal() instanceof User)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        User user = (User) authentication.getPrincipal();
        if (!user.isActive() || !"ACTIVE".equals(user.getAccountStatus())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        boolean isManager = authentication.getAuthorities().stream()
                .anyMatch(authority -> "ROLE_PROPERTY_MANAGER".equals(authority.getAuthority()));
        if (!isManager) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        // Use the signed-in user's ID so callers cannot choose another manager.
        String dashboard = dashboardService.getDashboard(user.getId());
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(dashboard);
    }
}
