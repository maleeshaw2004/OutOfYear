package com.fixora.manager.controller;

import com.fixora.dto.TechnicianRegistrationRequest;
import com.fixora.entity.User;
import com.fixora.manager.service.ManagerTechniciansService;
import java.util.List;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/manager/technician-directory")
public class ManagerTechniciansController {
    private final ManagerTechniciansService technicians;

    public ManagerTechniciansController(ManagerTechniciansService technicians) {
        this.technicians = technicians;
    }

    @GetMapping
    public ResponseEntity<?> list(Authentication auth) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(technicians.list(manager.getId()));
    }

    @GetMapping("/properties")
    public ResponseEntity<?> properties(Authentication auth) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(technicians.properties(manager.getId()));
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> add(Authentication auth, @ModelAttribute TechnicianRegistrationRequest request,
                                 @RequestParam long propertyId, @RequestParam String nic,
                                 @RequestParam List<String> skills, @RequestParam boolean available) {
        User manager = activeManager(auth);
        if (manager == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        technicians.add(manager, request, propertyId, nic, skills, available);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    private User activeManager(Authentication auth) {
        if (auth == null || !auth.isAuthenticated() || !(auth.getPrincipal() instanceof User user)) return null;
        boolean manager = auth.getAuthorities().stream()
                .anyMatch(role -> "ROLE_PROPERTY_MANAGER".equals(role.getAuthority()));
        return manager && user.isActive() && "ACTIVE".equals(user.getAccountStatus()) ? user : null;
    }
}
