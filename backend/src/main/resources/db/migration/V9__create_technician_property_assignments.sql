-- Create technician property assignments table

CREATE TABLE technician_property_assignments (
    id BIGSERIAL PRIMARY KEY,

    technician_id BIGINT NOT NULL,

    property_id BIGINT NOT NULL,

    manager_id BIGINT NOT NULL,

    assignment_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',

    assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    responded_at TIMESTAMP,

    CONSTRAINT fk_assignment_technician
        FOREIGN KEY (technician_id)
        REFERENCES users(id),

    CONSTRAINT fk_assignment_property
        FOREIGN KEY (property_id)
        REFERENCES properties(id),

    CONSTRAINT fk_assignment_manager
        FOREIGN KEY (manager_id)
        REFERENCES users(id),

    CONSTRAINT fk_assignment_manager_property
        FOREIGN KEY (manager_id, property_id)
        REFERENCES customer_property(manager_id, property_id),

    CONSTRAINT uq_technician_property
        UNIQUE (technician_id, property_id),

    CONSTRAINT ck_assignment_status
        CHECK (
            assignment_status IN (
                'PENDING',
                'ACCEPTED',
                'REJECTED'
            )
        )
);

-- Indexes for faster queries

CREATE INDEX idx_technician_assignments_technician
ON technician_property_assignments(technician_id);

CREATE INDEX idx_technician_assignments_manager
ON technician_property_assignments(manager_id);

CREATE INDEX idx_technician_assignments_status
ON technician_property_assignments(assignment_status);