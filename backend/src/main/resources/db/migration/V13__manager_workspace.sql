-- Existing profiles, properties, units and tickets remain the source of truth.
ALTER TABLE buildings ADD COLUMN block_code text, ADD COLUMN notes text,
    ADD CONSTRAINT uq_property_block_code UNIQUE (property_id, block_code);
ALTER TABLE resident_property ADD COLUMN move_in_date date;
ALTER TABLE technician_profiles ADD COLUMN available boolean NOT NULL DEFAULT true;
CREATE TABLE technician_skills (
    technician_id bigint REFERENCES technician_profiles(user_id) ON DELETE CASCADE,
    skill text CHECK (btrim(skill) <> ''),
    PRIMARY KEY (technician_id, skill)
);
INSERT INTO technician_skills (technician_id, skill)
SELECT user_id, specialization FROM technician_profiles WHERE btrim(specialization) <> '';

ALTER TABLE maintenance_tickets
    ADD COLUMN due_date date,
    ADD COLUMN estimated_minutes integer CHECK (estimated_minutes > 0),
    ADD COLUMN assignment_note text,
    ADD COLUMN archived_at timestamptz;

CREATE TABLE facility_assets (
    id bigserial PRIMARY KEY,
    building_id bigint NOT NULL REFERENCES buildings(id),
    name text NOT NULL CHECK (btrim(name) <> ''),
    asset_type text NOT NULL,
    location text NOT NULL,
    serial_number text,
    manufacturer text,
    model text,
    purchased_on date,
    warranty_expires_on date,
    asset_condition text NOT NULL DEFAULT 'Good',
    service_frequency text,
    notes text,
    photo_path text,
    created_at timestamptz NOT NULL DEFAULT now(),
    CHECK (warranty_expires_on >= purchased_on)
);
CREATE INDEX idx_assets_building ON facility_assets(building_id);
CREATE TABLE asset_services (
    id bigserial PRIMARY KEY,
    asset_id bigint NOT NULL REFERENCES facility_assets(id),
    serviced_on date NOT NULL,
    notes text
);
CREATE INDEX idx_asset_services_history ON asset_services(asset_id, serviced_on);

CREATE TABLE property_events (
    id bigserial PRIMARY KEY,
    property_id bigint NOT NULL REFERENCES properties(id),
    created_by bigint NOT NULL REFERENCES users(id),
    title text NOT NULL CHECK (btrim(title) <> ''),
    event_type text NOT NULL,
    description text,
    affected_area text NOT NULL,
    starts_at timestamptz NOT NULL,
    ends_at timestamptz NOT NULL,
    cancelled_at timestamptz,
    CHECK (ends_at > starts_at)
);
CREATE INDEX idx_events_schedule ON property_events(property_id, starts_at);
ALTER TABLE notifications ADD COLUMN event_id bigint REFERENCES property_events(id) ON DELETE SET NULL;

CREATE TABLE manager_preferences (
    manager_id bigint PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    email_alerts boolean NOT NULL DEFAULT true,
    site_alerts boolean NOT NULL DEFAULT true
);
