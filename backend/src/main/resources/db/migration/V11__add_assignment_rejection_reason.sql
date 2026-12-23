-- Add rejection reason to technician property assignments

ALTER TABLE technician_property_assignments
ADD COLUMN rejection_reason VARCHAR(500);

-- Existing assignments remain unchanged.
-- Rejection reason is required only when status is REJECTED.