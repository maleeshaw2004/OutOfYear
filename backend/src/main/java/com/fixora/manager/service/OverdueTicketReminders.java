package com.fixora.manager.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class OverdueTicketReminders {
    private final JdbcTemplate jdbc;

    public OverdueTicketReminders(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Scheduled(fixedDelay = 60000)
    public void remindManagers() {
        jdbc.update("""
                INSERT INTO notifications (user_id, ticket_id, title, message, notification_type)
                SELECT t.manager_id, t.id, 'Maintenance ticket overdue', '#' || t.id || ' · ' || t.title,
                       'TICKET_OVERDUE'
                FROM maintenance_tickets t
                WHERE t.archived_at IS NULL
                  AND t.ticket_status IN ('OPEN', 'ASSIGNED', 'IN_PROGRESS')
                  AND t.due_date < (now() AT TIME ZONE 'Asia/Colombo')::date
                  AND EXISTS (SELECT 1 FROM customer_property cp WHERE cp.manager_id = t.manager_id
                              AND cp.property_id = t.property_id)
                ON CONFLICT (ticket_id) WHERE notification_type = 'TICKET_OVERDUE' DO NOTHING
                """);
    }
}
