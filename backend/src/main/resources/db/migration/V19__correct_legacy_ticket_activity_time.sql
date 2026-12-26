-- Older tickets stored their creation time as Sri Lanka local time.
-- Correct only the creation entries copied by V18.
UPDATE ticket_activity a
SET happened_at = t.created_at AT TIME ZONE 'Asia/Colombo'
FROM maintenance_tickets t
WHERE a.ticket_id = t.id
  AND a.actor_id = t.resident_id
  AND a.description = 'Reported the issue'
  AND a.happened_at = t.created_at AT TIME ZONE 'UTC';
