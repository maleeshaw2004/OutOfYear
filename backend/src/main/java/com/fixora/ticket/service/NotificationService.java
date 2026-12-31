
package com.fixora.ticket.service;

import com.fixora.entity.User;
import com.fixora.ticket.dto.NotificationResponse;
import com.fixora.ticket.entity.MaintenanceNotification;
import com.fixora.ticket.repository.MaintenanceNotificationRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class NotificationService {

    private final MaintenanceNotificationRepository notificationRepository;

    public NotificationService(
            MaintenanceNotificationRepository notificationRepository) {

        this.notificationRepository = notificationRepository;
    }

    // Get all notifications belonging to logged-in user
    @Transactional(readOnly = true)
    public List<NotificationResponse> getMyNotifications(User user) {

        return notificationRepository
                .findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(NotificationResponse::new)
                .toList();
    }

    // Get unread notification count
    @Transactional(readOnly = true)
    public long getUnreadCount(User user) {

        return notificationRepository
                .countByUserIdAndIsReadFalse(user.getId());
    }

    // Mark one notification as read
    @Transactional
    public NotificationResponse markAsRead(
            User user,
            Long notificationId) {

        MaintenanceNotification notification =
                notificationRepository.findById(notificationId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Notification not found."
                                )
                        );

        // Verify notification ownership
        if (!notification.getUser().getId().equals(user.getId())) {
            throw new IllegalArgumentException(
                    "You cannot access this notification."
            );
        }

        notification.setRead(true);

        MaintenanceNotification savedNotification =
                notificationRepository.save(notification);

        return new NotificationResponse(savedNotification);
    }

    // Mark all notifications as read
    @Transactional
    public int markAllAsRead(User user) {

        List<MaintenanceNotification> notifications =
                notificationRepository
                        .findByUserIdAndIsReadFalseOrderByCreatedAtDesc(
                                user.getId()
                        );

        notifications.forEach(notification ->
                notification.setRead(true)
        );

        notificationRepository.saveAll(notifications);

        return notifications.size();
    }
}
