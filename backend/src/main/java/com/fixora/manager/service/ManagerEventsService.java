package com.fixora.manager.service;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ManagerEventsService {
    private static final ZoneId COLOMBO = ZoneId.of("Asia/Colombo");
    private static final List<String> TYPES = List.of("Water Cut", "Power Cut", "Maintenance", "Festival", "General");
    private final JdbcTemplate jdbc;

    public ManagerEventsService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public List<Event> list(long managerId) {
        return jdbc.query("""
                SELECT e.id, e.title, e.description, e.event_type, e.affected_area,
                       p.property_name, e.starts_at, e.ends_at,
                       CASE WHEN e.cancelled_at IS NOT NULL THEN 'Cancelled'
                            WHEN e.ends_at <= now() THEN 'Completed'
                            WHEN e.starts_at > now() THEN 'Upcoming'
                            ELSE 'Active' END AS status
                FROM property_events e
                JOIN customer_property cp USING (property_id)
                JOIN properties p ON p.id = e.property_id
                WHERE cp.manager_id = ?
                ORDER BY e.starts_at DESC, e.id DESC
                """, (row, index) -> new Event(row.getLong("id"), row.getString("title"), row.getString("description"),
                row.getString("event_type"), row.getString("affected_area"), row.getString("property_name"),
                row.getObject("starts_at", OffsetDateTime.class), row.getObject("ends_at", OffsetDateTime.class),
                row.getString("status")), managerId);
    }

    @Transactional(readOnly = true)
    public List<Area> areas(long managerId) {
        return jdbc.query("""
                SELECT p.id AS property_id, p.property_name, b.id AS building_id, b.building_name
                FROM customer_property cp JOIN properties p ON p.id = cp.property_id
                LEFT JOIN buildings b ON b.property_id = p.id
                WHERE cp.manager_id = ?
                ORDER BY p.property_name, b.building_name, b.id
                """, (row, index) -> new Area(row.getLong("property_id"), row.getString("property_name"),
                row.getObject("building_id", Long.class), row.getString("building_name")), managerId);
    }

    @Transactional
    public Map<String, Long> publish(long managerId, EventRequest request) {
        String title = request.title() == null ? "" : request.title().trim();
        String description = request.description() == null ? "" : request.description().trim();
        if (title.isEmpty() || title.length() > 150 || description.length() > 2000) {
            throw new IllegalArgumentException("Enter a title up to 150 characters and a description up to 2,000.");
        }
        if (request.type() == null || !TYPES.contains(request.type())) {
            throw new IllegalArgumentException("Choose a valid event type.");
        }
        LocalDateTime now = LocalDateTime.now(COLOMBO).truncatedTo(ChronoUnit.MINUTES);
        if (request.start() == null || request.end() == null || request.start().isBefore(now)
                || !request.end().isAfter(request.start()) || request.end().getYear() > 9999) {
            throw new IllegalArgumentException("Start must be now or later in Sri Lanka. End must be after start.");
        }

        // The selected property and optional building must belong to the signed-in manager.
        List<Long> ids = jdbc.query("""
                INSERT INTO property_events
                    (property_id, created_by, title, event_type, description, affected_area, starts_at, ends_at)
                SELECT cp.property_id, cp.manager_id, ?, ?, ?, coalesce(b.building_name, 'Whole property'), ?, ?
                FROM customer_property cp LEFT JOIN buildings b ON b.property_id = cp.property_id AND b.id = ?
                WHERE cp.manager_id = ? AND cp.property_id = ?
                  AND (CAST(? AS bigint) IS NULL OR b.id IS NOT NULL)
                RETURNING id
                """, (row, index) -> row.getLong(1), title, request.type(), description,
                request.start().atZone(COLOMBO).toOffsetDateTime(), request.end().atZone(COLOMBO).toOffsetDateTime(),
                request.buildingId(), managerId, request.propertyId(), request.buildingId());
        if (ids.isEmpty()) throw new IllegalArgumentException("Choose a property and affected area you manage.");
        long eventId = ids.get(0);

        // Publish in-app notices only to active residents with approved rooms in the affected area.
        jdbc.update("""
                INSERT INTO notifications (user_id, event_id, title, message, notification_type)
                SELECT DISTINCT rp.resident_id, e.id, e.title,
                       concat_ws(' · ', e.affected_area, nullif(e.description, '')), 'PROPERTY_EVENT'
                FROM property_events e
                JOIN resident_property rp ON rp.property_id = e.property_id
                JOIN users r ON r.id = rp.resident_id
                JOIN units u ON u.id = rp.unit_id
                JOIN floors f ON f.id = u.floor_id
                JOIN buildings b ON b.id = f.building_id AND b.property_id = e.property_id
                WHERE e.id = ? AND rp.application_status = 'APPROVED'
                  AND r.is_active AND r.account_status = 'ACTIVE'
                  AND (CAST(? AS bigint) IS NULL OR b.id = ?)
                """, eventId, request.buildingId(), request.buildingId());
        return Map.of("id", eventId);
    }

    @Transactional
    public void complete(long managerId, long id) {
        int changed = jdbc.update("""
                UPDATE property_events e SET ends_at = now()
                FROM customer_property cp
                WHERE e.id = ? AND cp.property_id = e.property_id AND cp.manager_id = ?
                  AND e.cancelled_at IS NULL AND e.starts_at < now() AND e.ends_at > now()
                """, id, managerId);
        if (changed == 0) throw new IllegalArgumentException("Only active events at properties you manage can be completed.");
    }

    public record Event(long id, String title, String description, String type, String area,
                        String property, OffsetDateTime start, OffsetDateTime end, String status) {}
    public record Area(long propertyId, String property, Long buildingId, String building) {}
    public record EventRequest(Long propertyId, Long buildingId, String title, String type,
                               String description, LocalDateTime start, LocalDateTime end) {}
}
