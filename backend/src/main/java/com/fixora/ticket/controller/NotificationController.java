
package com.fixora.ticket.controller;

import com.fixora.entity.User;
import com.fixora.ticket.dto.NotificationResponse;
import com.fixora.ticket.service.NotificationService;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(
            NotificationService notificationService) {

        this.notificationService = notificationService;
    }

    // Get all notifications
    @GetMapping
    public List<NotificationResponse> getMyNotifications(
            Authentication authentication) {

        User user = (User) authentication.getPrincipal();

        return notificationService.getMyNotifications(user);
    }

    // Get unread notification count
    @GetMapping("/unread-count")
    public Map<String, Long> getUnreadCount(
            Authentication authentication) {

        User user = (User) authentication.getPrincipal();

        return Map.of(
                "unreadCount",
                notificationService.getUnreadCount(user)
        );
    }

    // Mark one notification as read
    @PatchMapping("/{notificationId}/read")
    public NotificationResponse markAsRead(
            Authentication authentication,
            @PathVariable Long notificationId) {

        User user = (User) authentication.getPrincipal();

        return notificationService.markAsRead(
                user,
                notificationId
        );
    }

    // Mark all notifications as read
    @PatchMapping("/read-all")
    public Map<String, Object> markAllAsRead(
            Authentication authentication) {

        User user = (User) authentication.getPrincipal();

        int updatedCount =
                notificationService.markAllAsRead(user);

        return Map.of(
                "message", "All notifications marked as read.",
                "updatedCount", updatedCount
        );
    }
}
