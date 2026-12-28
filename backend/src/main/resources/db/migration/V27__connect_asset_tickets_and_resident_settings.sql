ALTER TABLE maintenance_tickets ADD COLUMN asset_id bigint REFERENCES facility_assets(id);
CREATE INDEX maintenance_tickets_asset ON maintenance_tickets(asset_id) WHERE asset_id IS NOT NULL;

ALTER TABLE resident_ticket_comments ADD COLUMN author_id bigint REFERENCES users(id);
UPDATE resident_ticket_comments SET author_id=resident_id;
ALTER TABLE resident_ticket_comments ALTER COLUMN author_id SET NOT NULL;

CREATE TABLE resident_preferences (
    resident_id bigint PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    language varchar(2) NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'si', 'ta')),
    ticket_alerts boolean NOT NULL DEFAULT true,
    notice_alerts boolean NOT NULL DEFAULT true
);
