-- =========================================
-- V12: ADD MAINTENANCE TICKET REJECTION REASON
-- =========================================

ALTER TABLE maintenance_tickets
ADD COLUMN rejection_reason VARCHAR(500);