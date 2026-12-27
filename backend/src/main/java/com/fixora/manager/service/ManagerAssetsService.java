package com.fixora.manager.service;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ManagerAssetsService {
    private static final List<String> TYPES = List.of("AC", "Lift", "Pump", "Electronics", "Plumbing", "Other");
    private static final List<String> CONDITIONS = List.of("Good", "Needs service", "Out of service");
    private final JdbcTemplate jdbc;

    public ManagerAssetsService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public List<Asset> list(long managerId) {
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Colombo"));
        return jdbc.query("""
                SELECT a.*, b.building_name,
                       (SELECT count(*) FROM asset_services s WHERE s.asset_id = a.id) AS service_count
                FROM facility_assets a
                JOIN buildings b ON b.id = a.building_id
                JOIN customer_property cp ON cp.property_id = b.property_id
                WHERE cp.manager_id = ?
                ORDER BY a.name, a.id
                """, (row, index) -> {
            LocalDate expiry = row.getObject("warranty_expires_on", LocalDate.class);
            String photo = row.getString("photo_path");
            // Display only image data saved by the asset photo form.
            if (photo != null && !photo.startsWith("data:image/")) photo = null;
            return new Asset(row.getLong("id"), row.getString("name"), row.getString("asset_type"),
                    row.getString("building_name"), row.getString("location"), row.getString("serial_number"),
                    row.getString("manufacturer"), row.getString("model"), row.getObject("purchased_on", LocalDate.class),
                    expiry, warranty(expiry, today), row.getString("asset_condition"), row.getString("service_frequency"),
                    row.getString("notes"), photo, row.getLong("service_count"));
        }, managerId);
    }

    @Transactional(readOnly = true)
    public List<BuildingOption> buildings(long managerId) {
        return jdbc.query("""
                SELECT b.id, b.building_name, p.property_name
                FROM buildings b JOIN customer_property cp ON cp.property_id = b.property_id
                JOIN properties p ON p.id = b.property_id WHERE cp.manager_id = ?
                ORDER BY p.property_name, b.building_name, b.id
                """, (row, index) -> new BuildingOption(row.getLong("id"), row.getString("building_name"),
                row.getString("property_name")), managerId);
    }

    @Transactional
    public Map<String, Long> add(long managerId, AssetRequest request) {
        String name = field(request.name(), "Equipment name", 150, true);
        String location = field(request.location(), "Location", 150, true);
        if (request.type() == null || !TYPES.contains(request.type())) throw new IllegalArgumentException("Choose an equipment category.");
        if (request.condition() == null || !CONDITIONS.contains(request.condition())) throw new IllegalArgumentException("Choose an equipment condition.");
        LocalDate purchased = request.purchased();
        LocalDate expiry = request.warrantyExpiry();
        if (purchased != null && (purchased.getYear() < 1 || purchased.isAfter(LocalDate.now(ZoneId.of("Asia/Colombo"))))) {
            throw new IllegalArgumentException("Purchase date cannot be in the future in Sri Lanka.");
        }
        if (expiry != null && (expiry.getYear() < 1 || expiry.getYear() > 9999 || (purchased != null && expiry.isBefore(purchased)))) {
            throw new IllegalArgumentException("Warranty end must be a valid date on or after purchase.");
        }
        List<Long> ids = jdbc.query("""
                INSERT INTO facility_assets (building_id, name, asset_type, location, serial_number,
                    manufacturer, model, purchased_on, warranty_expires_on, asset_condition,
                    service_frequency, notes, photo_path)
                SELECT b.id, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
                FROM buildings b JOIN customer_property cp ON cp.property_id = b.property_id
                WHERE cp.manager_id = ? AND b.id = ?
                RETURNING id
                """, (row, index) -> row.getLong(1), name, request.type(), location,
                field(request.serial(), "Serial number", 100, false),
                field(request.manufacturer(), "Manufacturer", 100, false),
                field(request.model(), "Model", 100, false), purchased, expiry, request.condition(),
                field(request.frequency(), "Frequency", 100, false),
                field(request.notes(), "Notes", 2000, false), photo(request.photo()), managerId, request.buildingId());
        if (ids.isEmpty()) throw new IllegalArgumentException("Choose a building you manage.");
        return Map.of("id", ids.get(0));
    }

    @Transactional
    public void updatePhoto(long managerId, long assetId, String value) {
        int updated = jdbc.update("""
                UPDATE facility_assets a SET photo_path = ?
                FROM buildings b JOIN customer_property cp ON cp.property_id = b.property_id
                WHERE a.id = ? AND a.building_id = b.id AND cp.manager_id = ?
                """, photo(value), assetId, managerId);
        if (updated == 0) throw new IllegalArgumentException("Asset not found.");
    }

    public List<ServiceEntry> serviceHistory(long managerId, long assetId) {
        return jdbc.query("""
                SELECT s.id, s.serviced_on, s.notes, s.next_service_on
                FROM asset_services s
                JOIN facility_assets a ON a.id = s.asset_id
                JOIN buildings b ON b.id = a.building_id
                JOIN customer_property cp ON cp.property_id = b.property_id
                WHERE a.id = ? AND cp.manager_id = ?
                ORDER BY s.serviced_on DESC, s.id DESC
                """, (row, index) -> new ServiceEntry(row.getLong("id"),
                row.getObject("serviced_on", LocalDate.class), row.getString("notes"),
                row.getObject("next_service_on", LocalDate.class)), assetId, managerId);
    }

    public void logService(long managerId, long assetId, ServiceRequest request) {
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Colombo"));
        LocalDate servicedOn = request.servicedOn();
        LocalDate nextServiceOn = request.nextServiceOn();
        String notes = request.notes() == null ? "" : request.notes().strip();
        if (servicedOn == null || servicedOn.getYear() < 1 || servicedOn.isAfter(today)) {
            throw new IllegalArgumentException("Enter a service date no later than today in Sri Lanka.");
        }
        if (nextServiceOn != null && (nextServiceOn.isBefore(servicedOn) || nextServiceOn.getYear() > 9999)) {
            throw new IllegalArgumentException("Enter a next service date on or after the service date.");
        }
        if (notes.isBlank() || notes.length() > 1000) {
            throw new IllegalArgumentException("Enter the work done in 1 to 1000 characters.");
        }
        int inserted = jdbc.update("""
                INSERT INTO asset_services (asset_id, serviced_on, notes, next_service_on)
                SELECT a.id, ?, ?, ?
                FROM facility_assets a
                JOIN buildings b ON b.id = a.building_id
                JOIN customer_property cp ON cp.property_id = b.property_id
                WHERE a.id = ? AND cp.manager_id = ?
                """, servicedOn, notes, nextServiceOn, assetId, managerId);
        if (inserted == 0) throw new IllegalArgumentException("Asset not found.");
    }

    public record ServiceEntry(long id, LocalDate servicedOn, String notes, LocalDate nextServiceOn) {}

    public record ServiceRequest(LocalDate servicedOn, String notes, LocalDate nextServiceOn) {}

    public List<Map<String, Object>> linkedTickets(long manager, long asset) {
        long building = managedBuilding(manager, asset);
        return jdbc.queryForList("""
                SELECT t.id, t.title, t.ticket_status AS status, t.created_at AS "createdAt"
                FROM maintenance_tickets t JOIN facility_assets a ON a.id=t.asset_id
                JOIN buildings b ON b.id=a.building_id JOIN customer_property cp ON cp.property_id=b.property_id
                WHERE a.id=? AND a.building_id=? AND cp.manager_id=? AND t.archived_at IS NULL
                ORDER BY t.created_at DESC, t.id DESC
                """, asset, building, manager);
    }

    public Map<String, Object> ticketOptions(long manager, long asset) {
        long building = managedBuilding(manager, asset);
        return Map.of("residents", jdbc.queryForList("""
                SELECT rp.resident_id AS "residentId", u.id AS "unitId", u.unit_number AS room,
                       concat_ws(' ', r.first_name,r.last_name) AS name
                FROM resident_property rp JOIN users r ON r.id=rp.resident_id
                JOIN units u ON u.id=rp.unit_id JOIN floors f ON f.id=u.floor_id
                JOIN buildings b ON b.id=f.building_id AND b.property_id=rp.property_id
                JOIN customer_property cp ON cp.property_id=b.property_id
                WHERE b.id=? AND cp.manager_id=? AND rp.application_status='APPROVED'
                  AND r.is_active AND r.account_status='ACTIVE'
                ORDER BY u.unit_number, name
                """, building, manager),
                "categories", jdbc.queryForList("SELECT name FROM maintenance_categories WHERE active ORDER BY lower(name)", String.class));
    }

    private long managedBuilding(long manager, long asset) {
        var buildings = jdbc.queryForList("""
                SELECT a.building_id FROM facility_assets a JOIN buildings b ON b.id=a.building_id
                JOIN customer_property cp ON cp.property_id=b.property_id
                WHERE a.id=? AND cp.manager_id=?
                """, Long.class, asset, manager);
        if (buildings.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Asset not found.");
        return buildings.get(0);
    }

    private String warranty(LocalDate expiry, LocalDate today) {
        if (expiry == null) return "Not recorded";
        return expiry.isBefore(today) ? "Expired" : "Valid";
    }

    private String field(String value, String label, int limit, boolean required) {
        String text = value == null ? "" : value.trim();
        if (text.isEmpty() && required) throw new IllegalArgumentException(label + " is required.");
        if (text.length() > limit) throw new IllegalArgumentException(label + " is too long (max " + limit + ").");
        return text.isEmpty() ? null : text;
    }

    private String photo(String value) {
        if (value == null || value.isBlank()) return null;
        int comma = value.indexOf(',');
        if (value.length() > 1_200_025 || comma < 0) {
            throw new IllegalArgumentException("Choose a JPG, PNG or WebP image up to 900 KB.");
        }
        String type = value.substring(0, comma);
        byte[] bytes;
        try {
            bytes = Base64.getDecoder().decode(value.substring(comma + 1));
        } catch (IllegalArgumentException error) {
            throw new IllegalArgumentException("This image could not be read.");
        }
        boolean valid = switch (type) {
            case "data:image/jpeg;base64" -> startsWith(bytes, 0xff, 0xd8, 0xff);
            case "data:image/png;base64" -> startsWith(bytes, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
            case "data:image/webp;base64" -> bytes.length >= 12 && startsWith(bytes, 'R', 'I', 'F', 'F')
                    && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P';
            default -> false;
        };
        if (!valid || bytes.length > 900_000) throw new IllegalArgumentException("Choose a JPG, PNG or WebP image up to 900 KB.");
        return value;
    }

    private boolean startsWith(byte[] bytes, int... signature) {
        if (bytes.length < signature.length) return false;
        for (int i = 0; i < signature.length; i++) {
            if ((bytes[i] & 0xff) != signature[i]) return false;
        }
        return true;
    }

    public record BuildingOption(long id, String name, String property) {}
    public record Asset(long id, String name, String type, String block, String location, String serial,
                        String manufacturer, String model, LocalDate purchased, LocalDate warrantyExpiry,
                        String warranty, String condition, String frequency, String notes, String photo, long serviceCount) {}
    public record AssetRequest(Long buildingId, String name, String type, String location, String serial,
                               String manufacturer, String model, LocalDate purchased, LocalDate warrantyExpiry,
                               String condition, String frequency, String notes, String photo) {}
}
