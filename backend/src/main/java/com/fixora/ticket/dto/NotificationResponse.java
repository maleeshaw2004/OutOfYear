
package com.fixora.ticket.dto;

import java.time.LocalDateTime;

import com.fixora.ticket.entity.MaintenanceNotification;

public class NotificationResponse {

    private Long id;
    private String title;
    private String message;
    private String notificationType;
    private boolean isRead;
    private LocalDateTime createdAt;
    private Long ticketId;

    public NotificationResponse(MaintenanceNotification notification) {
        this.id = notification.getId();
        this.title = notification.getTitle();
        this.message = notification.getMessage();
        this.notificationType = notification.getNotificationType();
        this.isRead = notification.isRead();
        this.createdAt = notification.getCreatedAt();

        if (notification.getTicket() != null) {
            this.ticketId = notification.getTicket().getId();
        }
    }

    public Long getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getMessage() {
        return message;
    }

    public String getNotificationType() {
        return notificationType;
    }

    public boolean isRead() {
        return isRead;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public Long getTicketId() {
        return ticketId;
    }
}

