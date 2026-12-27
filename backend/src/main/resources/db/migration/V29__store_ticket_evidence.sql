CREATE TABLE ticket_evidence (
    id bigserial PRIMARY KEY,
    ticket_id bigint NOT NULL REFERENCES maintenance_tickets(id) ON DELETE CASCADE,
    author_id bigint NOT NULL REFERENCES users(id),
    source varchar(15) NOT NULL CHECK (source IN ('TECHNICIAN', 'RESIDENT')),
    content_type varchar(40) NOT NULL CHECK (content_type IN ('image/jpeg', 'image/png')),
    content bytea NOT NULL CHECK (octet_length(content) BETWEEN 1 AND 5242880),
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ticket_evidence_ticket ON ticket_evidence(ticket_id,id);
