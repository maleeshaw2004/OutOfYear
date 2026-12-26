ALTER TABLE users ADD COLUMN resident_nic varchar(12);
CREATE UNIQUE INDEX uk_users_resident_nic ON users (resident_nic)
WHERE resident_nic IS NOT NULL;
