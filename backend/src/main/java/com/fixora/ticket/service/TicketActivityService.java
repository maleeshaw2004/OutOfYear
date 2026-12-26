package com.fixora.ticket.service;

import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class TicketActivityService {
    private final JdbcTemplate jdbc;

    public TicketActivityService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void record(long ticketId, long actorId, String description) {
        jdbc.update("INSERT INTO ticket_activity (ticket_id, actor_id, description) VALUES (?, ?, ?)",
                ticketId, actorId, description);
    }

    public List<Activity> list(long ticketId) {
        return jdbc.query("""
                SELECT a.id, a.description, a.happened_at,
                       coalesce(nullif(trim(concat_ws(' ', u.first_name, u.last_name)), ''), 'Unknown user') AS actor
                FROM ticket_activity a
                LEFT JOIN users u ON u.id = a.actor_id
                WHERE a.ticket_id = ?
                ORDER BY a.happened_at, a.id
                """, (row, index) -> new Activity(row.getLong("id"), row.getString("actor"),
                row.getString("description"), row.getObject("happened_at", OffsetDateTime.class)), ticketId);
    }

    public record Activity(long id, String actor, String description, OffsetDateTime happenedAt) {}
}
