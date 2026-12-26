ALTER TABLE technician_profiles ADD COLUMN nic varchar(12);
CREATE UNIQUE INDEX uk_technician_profiles_nic ON technician_profiles (nic) WHERE nic IS NOT NULL;
