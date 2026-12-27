ALTER TABLE maintenance_tickets DROP CONSTRAINT ck_ticket_status;
ALTER TABLE maintenance_tickets ADD CONSTRAINT ck_ticket_status
    CHECK (ticket_status IN ('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'PENDING_REVIEW', 'COMPLETED', 'CANCELLED'));

CREATE TABLE ticket_reviews (
    id bigserial PRIMARY KEY,
    ticket_id bigint NOT NULL REFERENCES maintenance_tickets(id) ON DELETE CASCADE,
    technician_id bigint NOT NULL REFERENCES users(id),
    work_notes varchar(2000) NOT NULL,
    submitted_at timestamptz NOT NULL DEFAULT now(),
    decision varchar(20) CHECK (decision IN ('APPROVED', 'RETURNED')),
    manager_notes varchar(2000),
    reviewed_at timestamptz
);
CREATE UNIQUE INDEX uq_pending_ticket_review ON ticket_reviews(ticket_id) WHERE decision IS NULL;
