ALTER TABLE maintenance_tickets DROP CONSTRAINT ck_ticket_status;
ALTER TABLE maintenance_tickets ADD CONSTRAINT ck_ticket_status
    CHECK (ticket_status IN ('OPEN','ASSIGNED','IN_PROGRESS','ON_HOLD','PENDING_REVIEW','COMPLETED','CANCELLED'));
ALTER TABLE maintenance_tickets ADD COLUMN hold_reason varchar(50), ADD COLUMN hold_notes varchar(1000),
    ADD COLUMN held_at timestamptz;

CREATE TABLE technician_leave_requests (
    id bigserial PRIMARY KEY,
    technician_id bigint NOT NULL REFERENCES users(id),
    property_id bigint NOT NULL REFERENCES properties(id),
    manager_id bigint NOT NULL REFERENCES users(id),
    kind varchar(20) NOT NULL CHECK (kind IN ('SICK','PERSONAL','RELIGIOUS','OTHER')),
    starts_on date NOT NULL,
    ends_on date NOT NULL CHECK (ends_on >= starts_on),
    reason varchar(1000) NOT NULL,
    status varchar(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','APPROVED','REJECTED')),
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX technician_leave_period ON technician_leave_requests(technician_id,starts_on,ends_on);

ALTER TABLE resident_repair_feedback
    ADD COLUMN professionalism smallint CHECK (professionalism BETWEEN 1 AND 5),
    ADD COLUMN quality smallint CHECK (quality BETWEEN 1 AND 5),
    ADD COLUMN punctuality smallint CHECK (punctuality BETWEEN 1 AND 5),
    ADD COLUMN communication smallint CHECK (communication BETWEEN 1 AND 5);

CREATE TABLE repair_reassignment_requests (
    id bigserial PRIMARY KEY,
    ticket_id bigint NOT NULL REFERENCES maintenance_tickets(id) ON DELETE CASCADE,
    previous_technician_id bigint REFERENCES users(id),
    reason varchar(1000) NOT NULL,
    requested_at timestamptz NOT NULL DEFAULT now(),
    assigned_at timestamptz
);
CREATE UNIQUE INDEX repair_reassignment_pending ON repair_reassignment_requests(ticket_id) WHERE assigned_at IS NULL;
