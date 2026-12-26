package com.fixora.manager.controller;

import com.fixora.entity.User;
import com.fixora.manager.service.ManagerAssetsService;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/manager/assets")
public class ManagerAssetsController {
    private final ManagerAssetsService assets;

    public ManagerAssetsController(ManagerAssetsService assets) {
        this.assets = assets;
    }

    @GetMapping
    public ResponseEntity<?> list(Authentication auth) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(assets.list(manager.getId()));
    }

    @GetMapping("/buildings")
    public ResponseEntity<?> buildings(Authentication auth) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.ok().body(assets.buildings(manager.getId()));
    }

    @PostMapping
    public ResponseEntity<?> add(Authentication auth, @RequestBody ManagerAssetsService.AssetRequest request) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.status(HttpStatus.CREATED).body(assets.add(manager.getId(), request));
    }

    @PatchMapping("/{id}/photo")
    public ResponseEntity<?> updatePhoto(Authentication auth, @PathVariable long id,
                                         @RequestBody PhotoRequest request) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        assets.updatePhoto(manager.getId(), id, request.photo());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/services")
    public ResponseEntity<?> serviceHistory(Authentication auth, @PathVariable long id) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(assets.serviceHistory(manager.getId(), id));
    }

    @PostMapping("/{id}/services")
    public ResponseEntity<?> logService(Authentication auth, @PathVariable long id,
                                        @RequestBody ManagerAssetsService.ServiceRequest request) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        assets.logService(manager.getId(), id, request);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    private User activeManager(Authentication auth) {
        if (auth == null || !auth.isAuthenticated() || !(auth.getPrincipal() instanceof User user)) return null;
        boolean manager = auth.getAuthorities().stream()
                .anyMatch(role -> "ROLE_PROPERTY_MANAGER".equals(role.getAuthority()));
        return manager && user.isActive() && "ACTIVE".equals(user.getAccountStatus()) ? user : null;
    }

    public record PhotoRequest(String photo) {}
}
