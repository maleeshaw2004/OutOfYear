-- One snapshot shared by the counters, charts and recent rows.
WITH manager AS (SELECT ?::bigint AS id),
-- Find the properties this manager can see.
managed AS (
    SELECT property_id, manager_id FROM customer_property
    WHERE manager_id = (SELECT id FROM manager)
),
-- Reuse the same visible tickets for counts, charts and recent activity.
tickets AS (
    SELECT t.*, ticket_status IN ('OPEN','ASSIGNED','IN_PROGRESS') AS outstanding
    FROM maintenance_tickets t JOIN managed USING (manager_id, property_id)
    WHERE archived_at IS NULL
),
-- Start with six months so months without tickets still show zero.
months AS (
    SELECT month, count(t.id) AS count
    FROM generate_series(date_trunc('month', current_date) - interval '5 months',
                         date_trunc('month', current_date), interval '1 month') AS s(month)
    LEFT JOIN tickets t ON t.due_date >= month AND t.due_date < month + interval '1 month'
    GROUP BY month
),
workload AS (
    SELECT u.id, concat_ws(' ', u.first_name, u.last_name) AS name, count(t.id) AS assigned
    FROM technician_property_assignments a JOIN managed USING (manager_id, property_id)
    JOIN users u ON u.id = a.technician_id
    LEFT JOIN tickets t ON t.property_id = a.property_id AND t.technician_id = u.id AND t.outstanding
    WHERE a.assignment_status = 'ACCEPTED'
    GROUP BY u.id ORDER BY assigned DESC, u.id LIMIT 4
),
events AS (
    SELECT e.id, title, event_type AS type, affected_area AS area, starts_at AS start
    FROM property_events e JOIN managed USING (property_id)
    WHERE cancelled_at IS NULL AND ends_at > now()
    ORDER BY starts_at, e.id LIMIT 3
),
recent AS (
    SELECT t.id, title, category, description, priority, ticket_status AS status,
           due_date AS due, concat_ws(' · ', b.building_name, r.unit_number) AS location,
           trim(concat_ws(' ', u.first_name, u.last_name)) AS "assignedTo", t.created_at
    FROM tickets t JOIN units r ON r.id = t.unit_id
    JOIN floors f ON f.id = r.floor_id
    JOIN buildings b ON b.id = f.building_id AND b.property_id = t.property_id
    LEFT JOIN users u ON u.id = t.technician_id
    ORDER BY t.created_at DESC, t.id DESC LIMIT 5
)
SELECT json_build_object(
    'residentCount', (SELECT count(DISTINCT resident_id) FROM resident_property JOIN managed USING (property_id)
                      WHERE application_status = 'APPROVED'),
    'unread', (SELECT count(*) FROM notifications n LEFT JOIN manager_preferences p ON p.manager_id = n.user_id
               WHERE n.user_id = (SELECT id FROM manager) AND NOT n.is_read AND coalesce(p.site_alerts, true)),
    'overdue', (SELECT count(*) FROM tickets WHERE outstanding AND due_date < current_date),
    'counts', (SELECT coalesce(json_object_agg(ticket_status, n), '{}')
               FROM (SELECT ticket_status, count(*) n FROM tickets GROUP BY ticket_status) totals),
    'trend', (SELECT json_agg(json_build_object('label', to_char(month,'Mon'), 'count', count) ORDER BY month) FROM months),
    'technicians', (SELECT coalesce(json_agg(w ORDER BY assigned DESC, id),'[]') FROM workload w),
    'events', (SELECT coalesce(json_agg(e ORDER BY start,id),'[]') FROM events e),
    'tickets', (SELECT coalesce(json_agg(r ORDER BY created_at DESC,id DESC),'[]') FROM recent r)
)::text
