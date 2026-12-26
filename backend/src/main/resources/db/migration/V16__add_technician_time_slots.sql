CREATE TABLE technician_time_slots (
    id bigserial PRIMARY KEY,
    technician_id bigint NOT NULL REFERENCES users(id),
    manager_id bigint NOT NULL,
    property_id bigint NOT NULL,
    starts_at timestamptz NOT NULL,
    ends_at timestamptz NOT NULL,
    ticket_id bigint UNIQUE REFERENCES maintenance_tickets(id) ON DELETE SET NULL,
    FOREIGN KEY (manager_id, property_id) REFERENCES customer_property(manager_id, property_id),
    CHECK (ends_at > starts_at)
);
CREATE INDEX idx_technician_slots_lookup ON technician_time_slots (technician_id, starts_at);
