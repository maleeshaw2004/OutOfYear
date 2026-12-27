ALTER TABLE properties
    ADD COLUMN subscription_plan varchar(20) NOT NULL DEFAULT 'Basic'
        CHECK (subscription_plan IN ('Basic', 'Pro', 'Enterprise')),
    ADD COLUMN subscription_status varchar(20) NOT NULL DEFAULT 'Active'
        CHECK (subscription_status IN ('Active', 'Trial', 'Suspended')),
    ADD COLUMN monthly_fee numeric(12,2) NOT NULL DEFAULT 0 CHECK (monthly_fee >= 0);

CREATE TABLE maintenance_categories (
    id bigserial PRIMARY KEY,
    name varchar(50) NOT NULL CHECK (btrim(name) <> ''),
    description varchar(500) NOT NULL DEFAULT '',
    active boolean NOT NULL DEFAULT true
);

CREATE UNIQUE INDEX uq_maintenance_categories_name ON maintenance_categories(lower(btrim(name)));

INSERT INTO maintenance_categories (name)
SELECT name FROM (
    SELECT DISTINCT ON (lower(btrim(category))) btrim(category) AS name
    FROM maintenance_tickets WHERE btrim(category) <> ''
    ORDER BY lower(btrim(category)), id
) existing;

