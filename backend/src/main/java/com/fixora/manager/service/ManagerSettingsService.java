package com.fixora.manager.service;

import com.fixora.entity.User;
import com.fixora.repository.UserRepository;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ManagerSettingsService {
    private final UserRepository users;
    private final JdbcTemplate jdbc;
    private final PasswordEncoder passwords;

    public ManagerSettingsService(UserRepository users, JdbcTemplate jdbc, PasswordEncoder passwords) {
        this.users = users;
        this.jdbc = jdbc;
        this.passwords = passwords;
    }

    @Transactional(readOnly = true)
    public Settings read(User manager) {
        return jdbc.queryForObject("""
                SELECT coalesce(p.site_alerts, true) AS site_alerts,
                       coalesce(p.email_alerts, true) AS email_alerts
                FROM users u LEFT JOIN manager_preferences p ON p.manager_id = u.id
                WHERE u.id = ?
                """, (row, number) -> view(manager, row.getBoolean("site_alerts"), row.getBoolean("email_alerts")),
                manager.getId());
    }

    @Transactional
    public Settings save(long managerId, SettingsRequest request) {
        User manager = users.findById(managerId)
                .orElseThrow(() -> new IllegalArgumentException("Manager account is unavailable."));
        String first = clean(request.firstName());
        String last = clean(request.lastName());
        String email = clean(request.email()).toLowerCase(Locale.ROOT);
        String phone = clean(request.phone()).replaceAll("[\\s()-]", "");
        if (first.isEmpty() || last.isEmpty() || first.length() > 100 || last.length() > 100) {
            throw new IllegalArgumentException("Enter a first and last name, each up to 100 characters.");
        }
        if (email.length() > 150 || !email.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+")) {
            throw new IllegalArgumentException("Enter a valid email address.");
        }
        if (phone.matches("0[1-9][0-9]{8}")) phone = "+94" + phone.substring(1);
        if (!phone.isEmpty() && !phone.matches("\\+94[1-9][0-9]{8}")) {
            throw new IllegalArgumentException("Use a Sri Lankan phone number in 0XXXXXXXXX or +94XXXXXXXXX format.");
        }
        if (request.siteAlerts() == null || request.emailAlerts() == null) {
            throw new IllegalArgumentException("Both alert preferences are required.");
        }

        if (!email.equalsIgnoreCase(manager.getEmail())) {
            String password = request.currentPassword();
            if (password == null || password.getBytes(StandardCharsets.UTF_8).length > 72
                    || !passwords.matches(password, manager.getPassword())) {
                throw new IllegalArgumentException("Enter your current password to change your email.");
            }
            boolean taken = Boolean.TRUE.equals(jdbc.queryForObject("""
                    SELECT EXISTS (SELECT 1 FROM users WHERE lower(email) = ? AND id <> ?)
                    """, Boolean.class, email, managerId));
            if (taken) throw new IllegalArgumentException("That email address is already in use.");
            manager.setEmail(email);
        }

        manager.setFirstName(first);
        manager.setLastName(last);
        manager.setPhone(phone.isEmpty() ? null : phone);
        try {
            users.saveAndFlush(manager);
        } catch (DataIntegrityViolationException error) {
            throw new IllegalArgumentException("That email address is already in use.");
        }
        jdbc.update("""
                INSERT INTO manager_preferences (manager_id, site_alerts, email_alerts)
                VALUES (?, ?, ?)
                ON CONFLICT (manager_id) DO UPDATE
                SET site_alerts = excluded.site_alerts, email_alerts = excluded.email_alerts
                """, managerId, request.siteAlerts(), request.emailAlerts());
        return view(manager, request.siteAlerts(), request.emailAlerts());
    }

    private Settings view(User manager, boolean siteAlerts, boolean emailAlerts) {
        return new Settings(manager.getFirstName(), manager.getLastName(), manager.getEmail(),
                manager.getPhone(), siteAlerts, emailAlerts);
    }

    private String clean(String value) {
        return value == null ? "" : value.trim();
    }

    public record Settings(String firstName, String lastName, String email, String phone,
                           boolean siteAlerts, boolean emailAlerts) {}

    public record SettingsRequest(String firstName, String lastName, String email, String phone,
                                  Boolean siteAlerts, Boolean emailAlerts, String currentPassword) {}
}
