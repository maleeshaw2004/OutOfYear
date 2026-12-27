ALTER TABLE properties
    ADD COLUMN country varchar(100) NOT NULL DEFAULT 'Sri Lanka',
    ADD COLUMN trial_ends_on date;

ALTER TABLE maintenance_categories
    ADD COLUMN icon varchar(20) NOT NULL DEFAULT 'Wrench'
        CHECK (icon IN ('Paintbrush', 'Wrench', 'Droplet', 'Zap', 'Fan', 'ShieldCheck', 'Lightbulb', 'Hammer'));
