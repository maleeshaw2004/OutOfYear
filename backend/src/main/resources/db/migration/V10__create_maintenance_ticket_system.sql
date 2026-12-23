-- =========================================
-- V10: MAINTENANCE TICKET SYSTEM
-- =========================================

-- 1. MAINTENANCE TICKETS

CREATE TABLE maintenance_tickets (

    id BIGSERIAL PRIMARY KEY,

    resident_id BIGINT NOT NULL,

    manager_id BIGINT NOT NULL,

    property_id BIGINT NOT NULL,

    unit_id BIGINT NOT NULL,

    technician_id BIGINT,

    title VARCHAR(150) NOT NULL,

    category VARCHAR(50) NOT NULL,

    description TEXT NOT NULL,

    priority VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',

    photo_path VARCHAR(500),

    ticket_status VARCHAR(30) NOT NULL DEFAULT 'OPEN',

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_ticket_resident
        FOREIGN KEY (resident_id)
        REFERENCES users(id),

    CONSTRAINT fk_ticket_manager
        FOREIGN KEY (manager_id)
        REFERENCES users(id),

    CONSTRAINT fk_ticket_property
        FOREIGN KEY (property_id)
        REFERENCES properties(id),

    CONSTRAINT fk_ticket_unit
        FOREIGN KEY (unit_id)
        REFERENCES units(id),

    CONSTRAINT fk_ticket_technician
        FOREIGN KEY (technician_id)
        REFERENCES users(id),

    CONSTRAINT ck_ticket_priority
        CHECK (
            priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')
        ),

    CONSTRAINT ck_ticket_status
        CHECK (
            ticket_status IN (
                'OPEN',
                'ASSIGNED',
                'IN_PROGRESS',
                'COMPLETED',
                'CANCELLED'
            )
        )
);


-- 2. NOTIFICATIONS

CREATE TABLE notifications (

    id BIGSERIAL PRIMARY KEY,

    user_id BIGINT NOT NULL,

    ticket_id BIGINT,

    title VARCHAR(150) NOT NULL,

    message TEXT NOT NULL,

    notification_type VARCHAR(50) NOT NULL,

    is_read BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_notification_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_notification_ticket
        FOREIGN KEY (ticket_id)
        REFERENCES maintenance_tickets(id)
        ON DELETE CASCADE
);


-- 3. INDEXES

CREATE INDEX idx_ticket_resident
ON maintenance_tickets(resident_id);

CREATE INDEX idx_ticket_manager
ON maintenance_tickets(manager_id);

CREATE INDEX idx_ticket_technician
ON maintenance_tickets(technician_id);

CREATE INDEX idx_ticket_status
ON maintenance_tickets(ticket_status);

CREATE INDEX idx_notifications_user
ON notifications(user_id);

CREATE INDEX idx_notifications_unread
ON notifications(user_id, is_read);