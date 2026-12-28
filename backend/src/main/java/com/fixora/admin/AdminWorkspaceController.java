package com.fixora.admin;

import com.fixora.entity.User;
import com.fixora.manager.service.ManagerNotificationsService;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/admin")
public class AdminWorkspaceController {
    private final AdminWorkspaceService admin;
    private final ManagerNotificationsService notifications;
    private final AdminTrackingService tracking;

    public AdminWorkspaceController(AdminWorkspaceService admin, ManagerNotificationsService notifications,
                                    AdminTrackingService tracking) {
        this.admin = admin;
        this.notifications = notifications;
        this.tracking = tracking;
    }

    @GetMapping("/tracking/{section}")
    public List<Map<String, Object>> tracking(@PathVariable String section) { return tracking.list(section); }

    @GetMapping("/tracking/tickets/{id}/activity")
    public List<Map<String, Object>> ticketActivity(@PathVariable long id) { return tracking.ticketActivity(id); }

    @GetMapping("/tracking/assets/{id}/services")
    public List<Map<String, Object>> assetHistory(@PathVariable long id) { return tracking.assetHistory(id); }

    @GetMapping("/apartments")
    public List<Map<String, Object>> apartments() { return admin.apartments(); }

    @GetMapping("/apartments/{id}/blocks")
    public List<Map<String, Object>> blocks(@PathVariable long id) { return tracking.blocks(id); }

    @GetMapping("/notification-preferences")
    public AdminTrackingService.Preferences preferences(@AuthenticationPrincipal User user) {
        return tracking.preferences(user.getId());
    }

    @PutMapping("/notification-preferences")
    public AdminTrackingService.Preferences savePreferences(@AuthenticationPrincipal User user,
                                                             @RequestBody AdminTrackingService.Preferences request) {
        return tracking.savePreferences(user.getId(), request);
    }

    @GetMapping("/managers")
    public List<Map<String, Object>> managers() { return admin.managers(); }

    @PostMapping("/apartments")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Long> addApartment(@AuthenticationPrincipal User user, @RequestBody AdminWorkspaceService.Apartment form) {
        return Map.of("id", admin.saveApartment(user.getId(), null, form));
    }

    @PutMapping("/apartments/{id}")
    public Map<String, Long> editApartment(@AuthenticationPrincipal User user, @PathVariable long id,
                                          @RequestBody AdminWorkspaceService.Apartment form) {
        return Map.of("id", admin.saveApartment(user.getId(), id, form));
    }

    @GetMapping("/categories")
    public List<Map<String, Object>> categories() { return admin.categories(); }

    @PostMapping("/categories")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Long> addCategory(@AuthenticationPrincipal User user, @RequestBody AdminWorkspaceService.Category form) {
        return Map.of("id", admin.saveCategory(user.getId(), null, form));
    }

    @PutMapping("/categories/{id}")
    public Map<String, Long> editCategory(@AuthenticationPrincipal User user, @PathVariable long id,
                                         @RequestBody AdminWorkspaceService.Category form) {
        return Map.of("id", admin.saveCategory(user.getId(), id, form));
    }

    @GetMapping("/analytics")
    public Map<String, Object> analytics(@RequestParam(required = false) LocalDate from,
                                         @RequestParam(required = false) LocalDate to) {
        return admin.analytics(from, to);
    }

    @GetMapping("/notifications")
    public List<ManagerNotificationsService.Notification> notifications(@AuthenticationPrincipal User user) {
        return notifications.list(user.getId());
    }

    @PatchMapping("/notifications/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markRead(@AuthenticationPrincipal User user, @PathVariable long id) {
        if (!notifications.markRead(user.getId(), id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found.");
        }
    }

    @PatchMapping("/notifications/read-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markAllRead(@AuthenticationPrincipal User user) {
        notifications.markAllRead(user.getId());
    }

    @GetMapping("/settings")
    public Map<String, Object> profile(@AuthenticationPrincipal User user) { return admin.profile(user.getId()); }

    @PutMapping("/settings")
    public Map<String, Object> saveProfile(@AuthenticationPrincipal User user, @RequestBody AdminWorkspaceService.Profile form) {
        admin.saveProfile(user.getId(), form);
        return admin.profile(user.getId());
    }

    @PutMapping("/settings/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@AuthenticationPrincipal User user, @RequestBody AdminWorkspaceService.PasswordChange form) {
        admin.changePassword(user.getId(), form);
    }
}
