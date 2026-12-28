package com.fixora.manager.service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ManagerCalendarService {
    private final JdbcTemplate jdbc;

    public ManagerCalendarService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public CalendarResponse getCalendar(long managerId, LocalDate today,
                                        LocalDate start, LocalDate end) {
        ZoneId sriLanka = ZoneId.of("Asia/Colombo");
        List<Ticket> tickets = jdbc.query("""
                SELECT t.id, t.title, t.category, t.ticket_status, t.due_date,
                       concat_ws(' · ', b.building_name, u.unit_number) AS location
                FROM maintenance_tickets t
                JOIN customer_property cp ON cp.property_id = t.property_id AND cp.manager_id = t.manager_id
                JOIN units u ON u.id = t.unit_id
                JOIN floors f ON f.id = u.floor_id
                JOIN buildings b ON b.id = f.building_id AND b.property_id = t.property_id
                WHERE t.manager_id = ? AND t.archived_at IS NULL
                  AND t.ticket_status <> 'CANCELLED' AND t.due_date IS NOT NULL
                ORDER BY t.due_date, t.id
                """, (row, number) -> new Ticket(row.getLong("id"), row.getString("title"),
                        row.getString("category"), row.getString("ticket_status"),
                        row.getObject("due_date", LocalDate.class), row.getString("location")), managerId);

        // Use midnight in Sri Lanka for both ends of the selected date range.
        List<Event> events = jdbc.query("""
                SELECT e.id, e.title, e.event_type, e.affected_area,
                       (e.starts_at AT TIME ZONE 'Asia/Colombo')::date AS start_date,
                       ((e.ends_at - interval '1 microsecond') AT TIME ZONE 'Asia/Colombo')::date AS end_date
                FROM property_events e
                JOIN customer_property cp ON cp.property_id = e.property_id
                WHERE cp.manager_id = ? AND e.cancelled_at IS NULL
                  AND e.starts_at < ? AND e.ends_at > ?
                ORDER BY e.starts_at, e.id
                """, (row, number) -> new Event(row.getLong("id"), row.getString("title"),
                        row.getString("event_type"), row.getString("affected_area"),
                        row.getObject("start_date", LocalDate.class), row.getObject("end_date", LocalDate.class)),
                managerId, end.plusDays(1).atStartOfDay(sriLanka).toOffsetDateTime(),
                start.atStartOfDay(sriLanka).toOffsetDateTime());

        LocalDate weekStart = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate weekEnd = weekStart.plusDays(6);
        LocalDate monthStart = today.withDayOfMonth(1);
        LocalDate monthEnd = monthStart.plusMonths(1).minusDays(1);
        long scheduled = tickets.stream().filter(t -> inRange(t.due(), monthStart, monthEnd)).count();
        long dueThisWeek = tickets.stream().filter(t -> !t.complete() && inRange(t.due(), weekStart, weekEnd)).count();
        long overdue = tickets.stream().filter(t -> !t.complete() && t.due().isBefore(today)).count();
        long completed = tickets.stream().filter(Ticket::complete).count();
        long completionRate = tickets.isEmpty() ? 0 : Math.round(100.0 * completed / tickets.size());

        return new CalendarResponse(today, start, end, scheduled, dueThisWeek, overdue, completionRate,
                tickets.stream().filter(t -> inRange(t.due(), start, end)).toList(), events);
    }

    private boolean inRange(LocalDate date, LocalDate start, LocalDate end) {
        return !date.isBefore(start) && !date.isAfter(end);
    }

    public record CalendarResponse(LocalDate today, LocalDate start, LocalDate end,
                                   long scheduled, long dueThisWeek, long overdue, long completionRate,
                                   List<Ticket> tickets, List<Event> events) {}

    public record Ticket(long id, String title, String category, String status, LocalDate due, String location) {
        boolean complete() {
            return "COMPLETED".equals(status);
        }
    }

    public record Event(long id, String title, String type, String area, LocalDate start, LocalDate end) {}
}
