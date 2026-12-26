package com.fixora.manager.service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class ManagerDashboardService {
    private final JdbcTemplate jdbc;
    private final String dashboardQuery;

    public ManagerDashboardService(JdbcTemplate jdbc) throws IOException {
        this.jdbc = jdbc;
        // Read the SQL once when Spring starts.
        this.dashboardQuery = new ClassPathResource("sql/manager-dashboard.sql")
                .getContentAsString(StandardCharsets.UTF_8);
    }

    public String getDashboard(long managerId) {
        // JdbcTemplate binds managerId to the ? in the SQL.
        return jdbc.queryForObject(dashboardQuery, String.class, managerId);
    }
}
