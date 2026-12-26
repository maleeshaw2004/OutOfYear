package com.fixora.manager.service;

import java.time.LocalDateTime;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class ManagerNotificationsService {
    private final JdbcTemplate jdbc;

    public ManagerNotificationsService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Notification> list(long managerId) {
        // A ticket link is usable only while the ticket belongs to this manager and is visible.
        return jdbc.query("""
                SELECT n.id, n.title, n.message, n.is_read, n.created_at, t.id AS visible_ticket_id,
                       CASE WHEN n.ticket_id IS NOT NULL OR n.notification_type LIKE 'MAINTENANCE_%' THEN 'Tickets'
                            WHEN n.event_id IS NOT NULL OR n.notification_type = 'PROPERTY_EVENT' THEN 'Announcements'
                            ELSE 'System' END AS category
                FROM notifications n
                LEFT JOIN maintenance_tickets t ON t.id = n.ticket_id AND t.manager_id = n.user_id
                     AND t.archived_at IS NULL AND EXISTS (
                       SELECT 1 FROM customer_property cp
                       WHERE cp.manager_id = t.manager_id AND cp.property_id = t.property_id
                     )
                WHERE n.user_id = ?
                ORDER BY n.created_at DESC, n.id DESC
                """, (row, index) -> new Notification(row.getLong("id"), row.getString("title"),
                row.getString("message"), row.getString("category"), row.getBoolean("is_read"),
                row.getObject("visible_ticket_id", Long.class), row.getObject("created_at", LocalDateTime.class)),
                managerId);
    }

    public long unreadCount(long managerId) {
        return jdbc.queryForObject("""
                SELECT count(*) FROM notifications n
                LEFT JOIN manager_preferences p ON p.manager_id = n.user_id
                WHERE n.user_id = ? AND NOT n.is_read AND coalesce(p.site_alerts, true)
                """, Long.class, managerId);
    }

    public boolean markRead(long managerId, long id) {
        return jdbc.update("UPDATE notifications SET is_read = true WHERE user_id = ? AND id = ?",
                managerId, id) == 1;
    }

    public void markAllRead(long managerId) {
        jdbc.update("UPDATE notifications SET is_read = true WHERE user_id = ? AND NOT is_read", managerId);
    }

    public record Notification(long id, String title, String body, String type,
                               boolean read, Long ticketId, LocalDateTime createdAt) {}
}
