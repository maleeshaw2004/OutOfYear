CREATE TABLE resident_repair_feedback (
    id bigserial PRIMARY KEY,
    ticket_id bigint NOT NULL REFERENCES maintenance_tickets(id) ON DELETE CASCADE,
    review_id bigint REFERENCES ticket_reviews(id) ON DELETE CASCADE,
    resident_id bigint NOT NULL REFERENCES users(id),
    technician_id bigint NOT NULL REFERENCES users(id),
    rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment varchar(1000) NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE NULLS NOT DISTINCT (ticket_id, review_id)
);
