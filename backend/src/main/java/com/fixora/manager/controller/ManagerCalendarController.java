package com.fixora.manager.controller;

import com.fixora.entity.User;
import com.fixora.manager.service.ManagerCalendarService;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ManagerCalendarController {
    private final ManagerCalendarService calendarService;

    public ManagerCalendarController(ManagerCalendarService calendarService) {
        this.calendarService = calendarService;
    }

    @GetMapping("/api/manager/calendar")
    public ResponseEntity<?> getCalendar(Authentication auth,
                                         @RequestParam(required = false) LocalDate start,
                                         @RequestParam(required = false) LocalDate end) {
        if (auth == null || !auth.isAuthenticated() || !(auth.getPrincipal() instanceof User user)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        boolean isManager = auth.getAuthorities().stream()
                .anyMatch(role -> "ROLE_PROPERTY_MANAGER".equals(role.getAuthority()));
        if (!isManager || !user.isActive() || !"ACTIVE".equals(user.getAccountStatus())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        LocalDate today = LocalDate.now(ZoneId.of("Asia/Colombo"));
        if (start == null && end == null) {
            start = today.withDayOfMonth(1);
            end = start.plusMonths(1).minusDays(1);
        }
        if (start == null || end == null || end.isBefore(start)
                || start.getYear() < 1 || end.getYear() > 9999
                || ChronoUnit.DAYS.between(start, end) >= 366) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Choose an ordered start and end date within 366 days."));
        }

        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(calendarService.getCalendar(user.getId(), today, start, end));
    }
}
