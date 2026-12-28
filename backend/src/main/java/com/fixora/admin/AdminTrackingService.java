package com.fixora.admin;

import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AdminTrackingService {
    private final JdbcTemplate jdbc;

    public AdminTrackingService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Map<String, Object>> list(String section) {
        String sql = switch (section) {
            case "managers" -> """
                    SELECT u.id || '-' || coalesce(p.id,0) AS id, concat_ws(' ', u.first_name, u.last_name) AS name,
                      p.id AS "propertyId", p.property_name AS property, u.email,
                      (SELECT count(*) FROM buildings b WHERE b.property_id = p.id) AS blocks,
                      CASE WHEN u.is_active AND u.account_status = 'ACTIVE' THEN 'Active' ELSE 'Inactive' END AS status
                    FROM users u LEFT JOIN customer_property cp ON u.id=cp.manager_id
                    LEFT JOIN properties p ON p.id=cp.property_id
                    WHERE EXISTS (SELECT 1 FROM user_roles ur JOIN roles r ON r.id=ur.role_id
                                  WHERE ur.user_id=u.id AND r.role_name='PROPERTY_MANAGER')
                    ORDER BY name, p.id
                    """;
            case "residents" -> """
                    SELECT rp.id, concat_ws(' ', u.first_name, u.last_name) AS name,
                      p.id AS "propertyId", p.property_name AS property, concat_ws(' · ', b.building_name, r.unit_number) AS room,
                      rp.move_in_date AS joined, initcap(replace(rp.application_status, '_', ' ')) AS status
                    FROM resident_property rp JOIN users u ON u.id=rp.resident_id JOIN properties p ON p.id=rp.property_id
                    JOIN units r ON r.id=rp.unit_id JOIN floors f ON f.id=r.floor_id JOIN buildings b ON b.id=f.building_id
                    ORDER BY name, rp.id
                    """;
            case "technicians" -> """
                    SELECT u.id || '-' || coalesce(a.id,0) AS id, concat_ws(' ', u.first_name, u.last_name) AS name,
                      p.id AS "propertyId", p.property_name AS property, t.specialization AS specialty,
                      CASE WHEN NOT u.is_active OR u.account_status <> 'ACTIVE' THEN initcap(u.account_status)
                           ELSE coalesce(initcap(a.assignment_status), 'Unassigned') END AS status
                    FROM users u LEFT JOIN technician_property_assignments a ON u.id=a.technician_id
                    LEFT JOIN properties p ON p.id=a.property_id LEFT JOIN technician_profiles t ON t.user_id=u.id
                    WHERE EXISTS (SELECT 1 FROM user_roles ur JOIN roles r ON r.id=ur.role_id
                                  WHERE ur.user_id=u.id AND r.role_name='TECHNICIAN')
                    ORDER BY name, a.id
                    """;
            case "tickets" -> """
                    SELECT t.id, t.title AS name, p.id AS "propertyId", p.property_name AS property,
                      t.category, initcap(t.priority) AS priority, t.due_date AS due,
                      CASE WHEN tech.id IS NULL THEN NULL ELSE concat_ws(' ', tech.first_name, tech.last_name) END AS assignee,
                      concat_ws(' ', r.first_name, r.last_name) AS resident, t.description AS notes,
                      concat_ws(' · ', b.building_name, u.unit_number) AS room,
                      CASE WHEN t.ticket_status = 'COMPLETED' THEN 'Resolved'
                           ELSE initcap(replace(t.ticket_status, '_', ' ')) END AS status
                    FROM maintenance_tickets t JOIN properties p ON p.id=t.property_id JOIN users r ON r.id=t.resident_id
                    JOIN units u ON u.id=t.unit_id JOIN floors f ON f.id=u.floor_id JOIN buildings b ON b.id=f.building_id
                    LEFT JOIN users tech ON tech.id=t.technician_id WHERE t.archived_at IS NULL
                    ORDER BY t.created_at DESC, t.id DESC
                    """;
            case "assets" -> """
                    SELECT a.id, a.name, p.id AS "propertyId", p.property_name AS property,
                      concat_ws(' · ', b.building_name, a.location) AS room, a.asset_condition AS status,
                      (SELECT s.next_service_on FROM asset_services s WHERE s.asset_id=a.id
                       ORDER BY s.serviced_on DESC, s.id DESC LIMIT 1) AS service
                    FROM facility_assets a JOIN buildings b ON b.id=a.building_id JOIN properties p ON p.id=b.property_id
                    ORDER BY a.name, a.id
                    """;
            case "reviews" -> """
                    SELECT r.id, t.title AS name, p.id AS "propertyId", p.property_name AS property,
                      t.id AS "ticketId", concat_ws(' ', u.first_name, u.last_name) AS technician,
                      (r.submitted_at AT TIME ZONE 'Asia/Colombo')::date AS submitted,
                      r.work_notes AS notes, r.manager_notes AS "managerNotes",
                      coalesce(initcap(r.decision), 'Pending Review') AS status
                    FROM ticket_reviews r JOIN maintenance_tickets t ON t.id=r.ticket_id
                    JOIN properties p ON p.id=t.property_id JOIN users u ON u.id=r.technician_id
                    ORDER BY r.submitted_at DESC, r.id DESC
                    """;
            case "notices" -> """
                    SELECT e.id, e.title AS name, p.id AS "propertyId", p.property_name AS property,
                      e.affected_area AS audience, (e.starts_at AT TIME ZONE 'Asia/Colombo')::date AS date,
                      e.description AS notes, CASE WHEN e.cancelled_at IS NOT NULL THEN 'Cancelled'
                       WHEN e.ends_at < now() THEN 'Ended' ELSE 'Scheduled' END AS status
                    FROM property_events e JOIN properties p ON p.id=e.property_id ORDER BY e.starts_at DESC, e.id DESC
                    """;
            case "billing" -> """
                    SELECT p.id, p.property_name AS name, p.id AS "propertyId", p.property_name AS property,
                      p.subscription_plan AS plan, p.monthly_fee AS fee, p.trial_ends_on AS date, p.subscription_status AS status
                    FROM properties p ORDER BY p.property_name, p.id
                    """;
            default -> throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Tracking section not found.");
        };
        return jdbc.queryForList(sql);
    }

    public List<Map<String, Object>> ticketActivity(long id) {
        if (id <= 0) throw new IllegalArgumentException("Enter a valid ticket ID.");
        return jdbc.queryForList("""
                SELECT a.id, coalesce(nullif(concat_ws(' ', u.first_name, u.last_name), ''), 'Unknown user') AS actor,
                       a.description, a.happened_at AS "happenedAt"
                FROM ticket_activity a JOIN maintenance_tickets t ON t.id=a.ticket_id
                LEFT JOIN users u ON u.id=a.actor_id
                WHERE t.id=? AND t.archived_at IS NULL ORDER BY a.happened_at, a.id
                """, id);
    }

    public List<Map<String, Object>> assetHistory(long id) {
        if (id <= 0) throw new IllegalArgumentException("Enter a valid asset ID.");
        return jdbc.queryForList("""
                SELECT id, serviced_on AS "servicedOn", notes, next_service_on AS "nextServiceOn"
                FROM asset_services WHERE asset_id=? ORDER BY serviced_on DESC, id DESC
                """, id);
    }

    public List<Map<String, Object>> blocks(long id) {
        return jdbc.queryForList("""
                SELECT b.id, b.building_name AS name,
                    (SELECT count(*) FROM floors f WHERE f.building_id=b.id) AS floors,
                    (SELECT count(*) FROM units u JOIN floors f ON f.id=u.floor_id WHERE f.building_id=b.id) AS rooms,
                    (SELECT count(DISTINCT rp.resident_id) FROM resident_property rp JOIN units u ON u.id=rp.unit_id
                     JOIN floors f ON f.id=u.floor_id WHERE f.building_id=b.id AND rp.application_status='APPROVED') AS residents,
                    (SELECT count(*) FROM maintenance_tickets t JOIN units u ON u.id=t.unit_id
                     JOIN floors f ON f.id=u.floor_id WHERE f.building_id=b.id AND t.archived_at IS NULL
                      AND t.ticket_status IN ('OPEN','ASSIGNED','IN_PROGRESS')) AS tickets
                FROM buildings b WHERE b.property_id=? ORDER BY b.building_name, b.id
                """, id);
    }

    public Preferences preferences(long id) {
        return jdbc.query("""
                SELECT default_filter, unread_first FROM admin_notification_preferences WHERE user_id=?
                """, (row, index) -> new Preferences(row.getString(1), row.getBoolean(2)), id)
                .stream().findFirst().orElse(new Preferences("All", false));
    }

    public Preferences savePreferences(long id, Preferences request) {
        if (request.defaultFilter() == null
                || !List.of("All", "Unread", "Tickets", "System", "Announcements").contains(request.defaultFilter())) {
            throw new IllegalArgumentException("Choose a valid notification filter.");
        }
        jdbc.update("""
                INSERT INTO admin_notification_preferences(user_id, default_filter, unread_first) VALUES (?, ?, ?)
                ON CONFLICT (user_id) DO UPDATE SET default_filter=excluded.default_filter, unread_first=excluded.unread_first
                """, id, request.defaultFilter(), request.unreadFirst());
        return request;
    }

    public record Preferences(String defaultFilter, boolean unreadFirst) {}
}
