CREATE TABLE admin_notification_preferences (
    user_id bigint PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    default_filter varchar(20) NOT NULL CHECK (default_filter IN ('All', 'Unread', 'Tickets', 'System', 'Announcements')),
    unread_first boolean NOT NULL DEFAULT false
);
