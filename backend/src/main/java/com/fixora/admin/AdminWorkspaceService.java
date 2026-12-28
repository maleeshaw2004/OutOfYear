package com.fixora.admin;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AdminWorkspaceService {
    private final JdbcTemplate jdbc;
    private final PasswordEncoder passwords;

    public AdminWorkspaceService(JdbcTemplate jdbc, PasswordEncoder passwords) {
        this.jdbc = jdbc;
        this.passwords = passwords;
    }

    public List<Map<String, Object>> apartments() {
        return jdbc.queryForList("""
                SELECT p.id, p.property_name AS name, p.property_type AS type, p.address, p.city, p.country,
                       coalesce(p.description, '') AS description, p.subscription_plan AS plan,
                       p.subscription_status AS status, p.monthly_fee AS fee,
                       p.trial_ends_on AS "trialEndsOn", p.created_at::date AS joined,
                       (SELECT count(DISTINCT a.technician_id) FROM technician_property_assignments a
                        WHERE a.property_id=p.id AND a.assignment_status='ACCEPTED') AS technicians,
                       (SELECT count(*) FROM maintenance_tickets t WHERE t.property_id=p.id AND t.archived_at IS NULL
                        AND t.ticket_status IN ('OPEN', 'ASSIGNED', 'IN_PROGRESS')) AS "openTickets",
                       (SELECT string_agg(concat_ws(' ', u.first_name, u.last_name), ', ' ORDER BY u.id)
                        FROM customer_property cp JOIN users u ON u.id = cp.manager_id
                        WHERE cp.property_id = p.id) AS managers,
                       (SELECT count(*) FROM buildings b WHERE b.property_id = p.id) AS blocks,
                       (SELECT count(DISTINCT rp.resident_id) FROM resident_property rp
                        WHERE rp.property_id = p.id AND rp.application_status = 'APPROVED') AS residents
                FROM properties p ORDER BY p.property_name, p.id
                """);
    }

    public List<Map<String, Object>> managers() {
        return jdbc.queryForList("""
                SELECT u.id, concat_ws(' ', u.first_name, u.last_name) AS name, u.email
                FROM users u JOIN user_roles ur ON ur.user_id = u.id JOIN roles r ON r.id = ur.role_id
                WHERE r.role_name = 'PROPERTY_MANAGER' AND u.is_active AND u.account_status = 'ACTIVE'
                ORDER BY name, u.id
                """);
    }

    @Transactional
    public long saveApartment(long adminId, Long id, Apartment request) {
        String name = required(request.name(), "Property name", 150);
        String type = required(request.type(), "Property type", 50);
        String city = required(request.city(), "City", 100);
        String country = request.country() == null ? "Sri Lanka" : required(request.country(), "Country", 100);
        String address = required(request.address(), "Address", 500);
        String description = optional(request.description(), "Description", 2000);
        if (request.plan() == null || !List.of("Basic", "Pro", "Enterprise").contains(request.plan())
                || request.status() == null || !List.of("Active", "Trial", "Suspended").contains(request.status())) {
            throw new IllegalArgumentException("Choose a valid plan and subscription status.");
        }
        BigDecimal fee = request.fee();
        if (fee == null || fee.signum() < 0 || fee.stripTrailingZeros().scale() > 2
                || fee.compareTo(new BigDecimal("9999999999.99")) > 0) {
            throw new IllegalArgumentException("Enter a valid monthly fee with at most two decimal places.");
        }
        int blocks = request.initialBlocks() == null ? 0 : request.initialBlocks();
        if (blocks < 0 || blocks > 100 || (id != null && blocks != 0)) {
            throw new IllegalArgumentException("Enter 0 to 100 initial blocks when creating an apartment.");
        }
        if (id == null) {
            id = jdbc.queryForObject("""
                    INSERT INTO properties (property_name, property_type, city, address, description, country,
                                            subscription_plan, subscription_status, monthly_fee, trial_ends_on)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?,
                            CASE WHEN ? = 'Trial' THEN (now() AT TIME ZONE 'Asia/Colombo')::date + 14 END)
                    RETURNING id
                    """, Long.class, name, type, city, address, description, country,
                    request.plan(), request.status(), fee, request.status());
            if (blocks > 0) {
                jdbc.update("""
                        INSERT INTO buildings (property_id, building_name)
                        SELECT ?, 'Block ' || n FROM generate_series(1, ?) AS blocks(n)
                        """, id, blocks);
            }
        } else {
            int updated = jdbc.update("""
                    UPDATE properties SET property_name = ?, property_type = ?, city = ?, address = ?,
                        description = ?, country = ?, subscription_plan = ?, subscription_status = ?, monthly_fee = ?,
                        trial_ends_on = CASE WHEN ? = 'Trial' THEN
                            coalesce(trial_ends_on, (now() AT TIME ZONE 'Asia/Colombo')::date + 14)
                            ELSE NULL END,
                        updated_at = now()
                    WHERE id = ?
                    """, name, type, city, address, description, country, request.plan(), request.status(), fee,
                    request.status(), id);
            if (updated == 0) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Apartment not found.");
        }
        if (request.managerId() != null) {
            int added = jdbc.update("""
                    INSERT INTO customer_property (manager_id, property_id)
                    SELECT u.id, ? FROM users u
                    WHERE u.id = ? AND u.is_active AND u.account_status = 'ACTIVE'
                      AND EXISTS (SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id
                                  WHERE ur.user_id = u.id AND r.role_name = 'PROPERTY_MANAGER')
                    ON CONFLICT (manager_id, property_id) DO UPDATE SET manager_id = excluded.manager_id
                    """, id, request.managerId());
            if (added == 0) throw new IllegalArgumentException("Choose an active property manager.");
        }
        notifyAdmin(adminId, "Apartment saved", name);
        return id;
    }

    public List<Map<String, Object>> categories() {
        return jdbc.queryForList("""
                SELECT c.id, c.name, c.description, c.active, c.icon,
                       (SELECT count(DISTINCT t.property_id) FROM maintenance_tickets t
                        WHERE lower(btrim(t.category)) = lower(c.name)) AS properties,
                       (SELECT count(*) FROM maintenance_tickets t
                        WHERE lower(btrim(t.category)) = lower(c.name)) AS tickets
                FROM maintenance_categories c ORDER BY lower(c.name)
                """);
    }

    @Transactional
    public long saveCategory(long adminId, Long id, Category request) {
        String name = required(request.name(), "Category name", 50);
        String description = optional(request.description(), "Description", 500);
        String icon = request.icon() == null ? "Wrench" : request.icon();
        if (!List.of("Paintbrush", "Wrench", "Droplet", "Zap", "Fan", "ShieldCheck", "Lightbulb", "Hammer").contains(icon)) {
            throw new IllegalArgumentException("Choose a valid category icon.");
        }
        try {
            if (id == null) {
                id = jdbc.queryForObject("""
                        INSERT INTO maintenance_categories (name, description, active, icon)
                        VALUES (?, ?, ?, ?) RETURNING id
                        """, Long.class, name, description, request.active(), icon);
            } else {
                List<String> previous = jdbc.query("""
                        SELECT name FROM maintenance_categories WHERE id = ? FOR UPDATE
                        """, (row, index) -> row.getString("name"), id);
                if (previous.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found.");
                jdbc.update("UPDATE maintenance_categories SET name = ?, description = ?, active = ?, icon = ? WHERE id = ?",
                        name, description, request.active(), icon, id);
                if (!name.equals(previous.get(0))) {
                    jdbc.update("UPDATE maintenance_tickets SET category = ? WHERE lower(btrim(category)) = lower(?)",
                            name, previous.get(0));
                }
            }
        } catch (DuplicateKeyException error) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A category with that name already exists.");
        }
        notifyAdmin(adminId, "Category saved", name);
        return id;
    }

    public Map<String, Object> analytics(LocalDate from, LocalDate to) {
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Colombo"));
        LocalDate start = from == null ? today.withDayOfMonth(1) : from;
        LocalDate end = to == null ? today : to;
        if (start.getYear() < 1 || end.getYear() > 9999 || start.isAfter(end)) {
            throw new IllegalArgumentException("Choose a valid start and end date.");
        }
        var totals = jdbc.queryForMap("""
                SELECT count(*) AS apartments,
                       count(*) FILTER (WHERE subscription_status = 'Active') AS active,
                       count(*) FILTER (WHERE subscription_status = 'Trial') AS trial,
                       count(*) FILTER (WHERE subscription_status = 'Suspended') AS suspended,
                       coalesce(sum(monthly_fee) FILTER (WHERE subscription_status = 'Active'), 0) AS fees,
                       (SELECT count(DISTINCT resident_id) FROM resident_property
                        WHERE application_status = 'APPROVED') AS residents
                FROM properties
                """);
        var tickets = jdbc.queryForList("""
                SELECT t.ticket_status AS status, count(*) AS count
                FROM maintenance_tickets t WHERE t.created_at >= ? AND t.created_at < ?
                GROUP BY t.ticket_status ORDER BY count DESC, status
                """, start, end.plusDays(1));
        var ranked = jdbc.queryForList("""
                SELECT p.property_name AS name, count(*) AS count
                FROM maintenance_tickets t JOIN properties p ON p.id = t.property_id
                WHERE t.created_at >= ? AND t.created_at < ?
                GROUP BY p.id, p.property_name ORDER BY count DESC, name, p.id LIMIT 5
                """, start, end.plusDays(1));
        LocalDate growthStart = end.withDayOfMonth(1).minusMonths(5);
        var growth = jdbc.queryForList("""
                SELECT to_char(m.month, 'Mon') AS month,
                    (SELECT count(*) FROM properties p WHERE p.created_at >= m.month
                     AND p.created_at < m.month + interval '1 month') AS apartments,
                    (SELECT count(DISTINCT resident_id) FROM resident_property
                     WHERE created_at >= m.month AND created_at < m.month + interval '1 month'
                       AND application_status = 'APPROVED') AS residents
                FROM generate_series(?::timestamp, ?::timestamp, interval '1 month') m(month)
                """, growthStart, end.withDayOfMonth(1));
        return Map.of("totals", totals, "tickets", tickets, "ranked", ranked, "growth", growth);
    }

    public Map<String, Object> profile(long id) {
        return jdbc.queryForMap("""
                SELECT first_name AS "firstName", last_name AS "lastName", email, coalesce(phone, '') AS phone
                FROM users WHERE id = ?
                """, id);
    }

    @Transactional
    public void saveProfile(long id, Profile request) {
        String email = required(request.email(), "Email", 150).toLowerCase(Locale.ROOT);
        String phone = optional(request.phone(), "Phone", 20);
        if (!email.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+")) throw new IllegalArgumentException("Enter a valid email address.");
        if (!phone.isEmpty() && !phone.replaceAll("[ ()-]", "").matches("(?:0|\\+94)[1-9][0-9]{8}")) {
            throw new IllegalArgumentException("Enter a Sri Lankan phone number starting with 0 or +94.");
        }
        Map<String, Object> account = jdbc.queryForMap("SELECT email, password FROM users WHERE id = ? FOR UPDATE", id);
        if (!email.equalsIgnoreCase((String) account.get("email"))) {
            verifyCurrentPassword(request.currentPassword(), (String) account.get("password"));
        }
        try {
            jdbc.update("""
                    UPDATE users SET first_name = ?, last_name = ?, email = ?, phone = ?, updated_at = now()
                    WHERE id = ?
                    """, required(request.firstName(), "First name", 100),
                    required(request.lastName(), "Last name", 100), email, phone, id);
        } catch (DuplicateKeyException error) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This email is already in use.");
        }
    }

    @Transactional
    public void changePassword(long id, PasswordChange request) {
        String currentHash = jdbc.queryForObject("SELECT password FROM users WHERE id = ? FOR UPDATE", String.class, id);
        verifyCurrentPassword(request.currentPassword(), currentHash);
        String next = request.newPassword();
        if (next == null || next.isBlank() || next.length() < 8 || next.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("Use at least 8 characters and no more than 72 UTF-8 bytes.");
        }
        if (!next.equals(request.confirmPassword()) || next.equals(request.currentPassword())) {
            throw new IllegalArgumentException("Enter a different password and confirm it.");
        }
        jdbc.update("UPDATE users SET password = ?, updated_at = now() WHERE id = ?", passwords.encode(next), id);
    }

    private void verifyCurrentPassword(String password, String hash) {
        if (password == null || password.getBytes(StandardCharsets.UTF_8).length > 72 || !passwords.matches(password, hash)) {
            throw new IllegalArgumentException("Enter your current password.");
        }
    }

    private void notifyAdmin(long id, String title, String message) {
        jdbc.update("""
                INSERT INTO notifications (user_id, title, message, notification_type)
                VALUES (?, ?, ?, 'ADMIN_ACTIVITY')
                """, id, title, message);
    }

    private String required(String value, String field, int max) {
        String text = optional(value, field, max);
        if (text.isEmpty()) throw new IllegalArgumentException(field + " is required.");
        return text;
    }

    private String optional(String value, String field, int max) {
        String text = value == null ? "" : value.strip();
        if (text.length() > max) throw new IllegalArgumentException(field + " must be at most " + max + " characters.");
        return text;
    }

    public record Apartment(String name, String type, String city, String address, String description, String country,
                            String plan, String status, BigDecimal fee, Long managerId, Integer initialBlocks) {}
    public record Category(String name, String description, boolean active, String icon) {}
    public record Profile(String firstName, String lastName, String email, String phone, String currentPassword) {}
    public record PasswordChange(String currentPassword, String newPassword, String confirmPassword) {}
}
