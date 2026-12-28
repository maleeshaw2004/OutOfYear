CREATE TABLE resident_ticket_comments (
    id bigserial PRIMARY KEY,
    ticket_id bigint NOT NULL REFERENCES maintenance_tickets(id) ON DELETE CASCADE,
    resident_id bigint NOT NULL REFERENCES users(id),
    message varchar(1000) NOT NULL CHECK (btrim(message) <> ''),
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX resident_ticket_comments_ticket ON resident_ticket_comments(ticket_id, id);
