package com.fixora.manager.service;

import java.util.List;
import java.util.Map;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ManagerBuildingsService {
    private final JdbcTemplate jdbc;

    public ManagerBuildingsService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public List<RoomRow> list(long managerId) {
        return jdbc.query("""
                SELECT p.id AS property_id, p.property_name, b.id AS building_id, b.building_name,
                       b.block_code, b.notes, f.id AS floor_id, f.floor_name, u.id AS unit_id,
                       u.unit_number, u.unit_type, u.availability_status, rp.resident_id,
                       CASE WHEN r.id IS NOT NULL THEN concat_ws(' ', r.first_name, r.last_name) END AS resident_name,
                       CASE WHEN rp.application_status = 'PENDING' OR
                                      rp.move_in_date > (now() AT TIME ZONE 'Asia/Colombo')::date THEN 'Reserved'
                            WHEN rp.application_status = 'APPROVED' THEN 'Occupied'
                            WHEN u.availability_status = 'ON_HOLD' THEN 'On Hold'
                            ELSE 'Vacant' END AS room_status,
                       (SELECT count(*) FROM maintenance_tickets t WHERE t.unit_id = u.id
                          AND t.manager_id = cp.manager_id AND t.property_id = p.id
                          AND t.archived_at IS NULL AND t.ticket_status IN ('OPEN','ASSIGNED','IN_PROGRESS')) AS open_tickets
                FROM customer_property cp JOIN properties p ON p.id = cp.property_id
                LEFT JOIN buildings b ON b.property_id = p.id
                LEFT JOIN floors f ON f.building_id = b.id
                LEFT JOIN units u ON u.floor_id = f.id
                LEFT JOIN resident_property rp ON rp.unit_id = u.id AND rp.property_id = p.id
                     AND rp.application_status IN ('PENDING','APPROVED')
                LEFT JOIN users r ON r.id = rp.resident_id
                WHERE cp.manager_id = ?
                ORDER BY p.property_name, p.id, b.building_name, b.id, f.floor_number, f.id, u.unit_number, u.id
                """, (row, index) -> new RoomRow(row.getLong("property_id"), row.getString("property_name"),
                row.getObject("building_id", Long.class), row.getString("building_name"),
                row.getString("block_code"), row.getString("notes"), row.getObject("floor_id", Long.class),
                row.getString("floor_name"), row.getObject("unit_id", Long.class), row.getString("unit_number"),
                row.getString("unit_type"), row.getString("room_status"), row.getObject("resident_id", Long.class),
                row.getString("resident_name"), row.getLong("open_tickets")), managerId);
    }

    @Transactional
    public Map<String, Long> add(long managerId, BlockRequest request) {
        String name = field(request.name(), "Block name", 100);
        String code = field(request.code(), "Block code", 50);
        String notes = field(request.notes(), "Block notes", 2000);
        if (name == null) throw new IllegalArgumentException("Enter a block name.");
        Integer floors = request.floors();
        int rooms = request.rooms() == null ? 0 : request.rooms();
        if (floors == null || floors < 1 || floors > 50) {
            throw new IllegalArgumentException("Choose between 1 and 50 floors.");
        }
        if (rooms < 0 || rooms > Math.min(500, floors * 99)) {
            throw new IllegalArgumentException("Choose 0 to 500 rooms, with at most 99 rooms per floor.");
        }

        if (code != null && Boolean.TRUE.equals(jdbc.queryForObject("""
                SELECT EXISTS (
                    SELECT 1 FROM buildings b
                    JOIN customer_property cp ON cp.property_id = b.property_id
                    WHERE cp.manager_id = ? AND b.property_id = ?
                      AND lower(btrim(b.block_code)) = lower(btrim(?))
                )
                """, Boolean.class, managerId, request.propertyId(), code))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "That block code is already used at this property.");
        }

        List<Long> buildings;
        try {
            buildings = jdbc.query("""
                    INSERT INTO buildings (property_id, building_name, block_code, notes)
                    SELECT property_id, ?, ?, ? FROM customer_property
                    WHERE manager_id = ? AND property_id = ?
                    RETURNING id
                    """, (row, index) -> row.getLong(1), name, code, notes, managerId, request.propertyId());
        } catch (DuplicateKeyException error) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "That block code is already used at this property.");
        }
        if (buildings.isEmpty()) throw new IllegalArgumentException("Choose a property you manage.");

        long buildingId = buildings.get(0);
        for (int floor = 1; floor <= floors; floor++) {
            long floorId = jdbc.queryForObject("""
                    INSERT INTO floors (building_id, floor_name, floor_number) VALUES (?, ?, ?) RETURNING id
                    """, Long.class, buildingId, "Floor " + floor, floor);
            // Spread the requested total across the floors, filling earlier floors first.
            int roomsOnFloor = rooms / floors + (floor <= rooms % floors ? 1 : 0);
            if (roomsOnFloor > 0) {
                jdbc.update("""
                        INSERT INTO units (floor_id, unit_number, unit_type)
                        SELECT ?, CAST(? + room_number AS text), 'STANDARD'
                        FROM generate_series(1, ?) AS room_numbers(room_number)
                        """, floorId, floor * 100, roomsOnFloor);
            }
        }
        return Map.of("id", buildingId);
    }

    private String field(String value, String label, int max) {
        String text = value == null ? "" : value.trim();
        if (text.length() > max) throw new IllegalArgumentException(label + " is too long (max " + max + ").");
        return text.isEmpty() ? null : text;
    }

    public record BlockRequest(Long propertyId, String name, String code, String notes, Integer floors, Integer rooms) {}
    public record RoomRow(long propertyId, String property, Long buildingId, String building,
                          String code, String notes, Long floorId, String floor, Long roomId, String room,
                          String roomType, String roomStatus, Long residentId, String resident, long openTickets) {}
}
