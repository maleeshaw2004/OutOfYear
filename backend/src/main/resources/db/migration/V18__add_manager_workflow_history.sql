CREATE TABLE ticket_activity (
    id bigserial PRIMARY KEY,
    ticket_id bigint NOT NULL REFERENCES maintenance_tickets(id) ON DELETE CASCADE,
    actor_id bigint REFERENCES users(id) ON DELETE SET NULL,
    description text NOT NULL,
    happened_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_ticket_activity_ticket ON ticket_activity(ticket_id, happened_at, id);

INSERT INTO ticket_activity (ticket_id, actor_id, description, happened_at)
SELECT id, resident_id, 'Reported the issue', created_at AT TIME ZONE 'UTC'
FROM maintenance_tickets;

CREATE UNIQUE INDEX uq_ticket_overdue_reminder ON notifications(ticket_id)
WHERE notification_type = 'TICKET_OVERDUE';

ALTER TABLE resident_property DROP CONSTRAINT chk_resident_application_status;
ALTER TABLE resident_property
    ADD CONSTRAINT chk_resident_application_status
        CHECK (application_status IN ('PENDING', 'APPROVED', 'REJECTED', 'MOVED_OUT')),
    ADD COLUMN moved_out_date date;

ALTER TABLE asset_services
    ADD COLUMN next_service_on date CHECK (next_service_on >= serviced_on);
