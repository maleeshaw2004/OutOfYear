package com.fixora.fixora;

import com.fixora.manager.service.ManagerAssetsService;
import com.fixora.repository.UserRepository;
import com.fixora.resident.ResidentPortalService;
import com.fixora.ticket.service.MaintenanceTicketService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class ResidentBackendIntegrationTest {
    @Autowired JdbcTemplate db;
    @Autowired UserRepository users;
    @Autowired MaintenanceTicketService tickets;
    @Autowired ManagerAssetsService assets;
    @Autowired ResidentPortalService resident;

    @Test
    void verifiesAssetTicketAndResidentConversation() {
        long manager = user("PROPERTY_MANAGER");
        long otherManager = user("PROPERTY_MANAGER");
        long residentId = user("RESIDENT");
        long technician = user("TECHNICIAN");
        long property = insert("INSERT INTO properties(property_name,property_type,address,city) VALUES ('Test','APARTMENT','Test Street','Colombo') RETURNING id");
        db.update("INSERT INTO customer_property(manager_id,property_id) VALUES (?,?)", manager, property);
        long building = insert("INSERT INTO buildings(property_id,building_name) VALUES (?,'Block A') RETURNING id", property);
        long floor = insert("INSERT INTO floors(building_id,floor_name,floor_number) VALUES (?,'First',1) RETURNING id", building);
        long unit = insert("INSERT INTO units(floor_id,unit_number) VALUES (?,'101') RETURNING id", floor);
        db.update("INSERT INTO resident_property(resident_id,property_id,unit_id,application_status) VALUES (?,?,?,'APPROVED')", residentId, property, unit);
        long asset = insert("INSERT INTO facility_assets(building_id,name,asset_type,location) VALUES (?,'Pump','Plumbing','Room 101') RETURNING id", building);

        String category = db.queryForObject("SELECT min(name) FROM maintenance_categories WHERE active", String.class);
        var request = new MaintenanceTicketService.AssetTicket(residentId, unit, "Pump leaking", category, "Leak under pump", "MEDIUM");
        assertEquals(404, assertThrows(ResponseStatusException.class,
                () -> tickets.createAssetTicket(users.findById(otherManager).orElseThrow(), asset, request)).getStatusCode().value());
        var invalidRoom = new MaintenanceTicketService.AssetTicket(residentId, -1L, "Pump leaking", category, "Leak under pump", "MEDIUM");
        assertThrows(IllegalArgumentException.class,
                () -> tickets.createAssetTicket(users.findById(manager).orElseThrow(), asset, invalidRoom));
        assertNotNull(assets.ticketOptions(manager, asset).get("residents"));
        long ticket = tickets.createAssetTicket(users.findById(manager).orElseThrow(), asset, request).getId();
        assertEquals(ticket, ((Number) assets.linkedTickets(manager, asset).get(0).get("id")).longValue());
        assertEquals(1, resident.support(residentId).size());
        resident.addComment(residentId, ticket, "There is still a leak.");
        assertThrows(ResponseStatusException.class, () -> resident.reply(technician, ticket, "I will check."));
        db.update("UPDATE maintenance_tickets SET technician_id=? WHERE id=?", technician, ticket);
        assertEquals(1, resident.technicianComments(technician, ticket).size());
        resident.reply(technician, ticket, "I will check.");
        assertEquals("TECHNICIAN", resident.comments(residentId, ticket).get(1).get("authorRole"));
        assertTrue(resident.notifications(residentId).stream().anyMatch(alert -> "Technician replied".equals(alert.get("title"))));
        assertEquals(404, assertThrows(ResponseStatusException.class,
                () -> resident.comments(-1, ticket)).getStatusCode().value());
        resident.savePreferences(residentId, new ResidentPortalService.Preferences("ta", false, true));
        assertEquals("ta", resident.preferences(residentId).language());
        assertTrue(resident.notifications(residentId).isEmpty());
        assertThrows(IllegalArgumentException.class, () -> resident.savePreferences(residentId,
                new ResidentPortalService.Preferences("invalid", true, true)));
    }

    private long user(String role) {
        String name = "fixture-" + java.util.UUID.randomUUID().toString().substring(0, 10);
        long id = insert("INSERT INTO users(first_name,last_name,email,password,username) VALUES ('Test','User',?,'fixture',?) RETURNING id",
                name + "@example.com", name);
        db.update("INSERT INTO user_roles(user_id,role_id) SELECT ?,id FROM roles WHERE role_name=?", id, role);
        return id;
    }

    private long insert(String sql, Object... parameters) {
        return db.queryForObject(sql, Long.class, parameters);
    }
}
