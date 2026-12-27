ALTER TABLE technician_leave_requests ADD COLUMN document bytea,
    ADD COLUMN document_type varchar(25),
    ADD CHECK (document IS NULL OR octet_length(document) BETWEEN 1 AND 5242880);

CREATE TABLE ticket_parts_requests (
    id bigserial PRIMARY KEY,
    ticket_id bigint NOT NULL REFERENCES maintenance_tickets(id) ON DELETE CASCADE,
    technician_id bigint NOT NULL REFERENCES users(id),
    part varchar(150) NOT NULL,
    quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 999),
    notes varchar(1000) NOT NULL DEFAULT '',
    status varchar(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','APPROVED','REJECTED')),
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ticket_parts_requests_ticket ON ticket_parts_requests(ticket_id,id);
