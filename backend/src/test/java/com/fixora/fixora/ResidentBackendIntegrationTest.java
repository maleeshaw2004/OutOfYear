package com.fixora.fixora;

import com.fixora.manager.service.ManagerAssetsService;
import com.fixora.repository.UserRepository;
import com.fixora.resident.ResidentPortalService;
import com.fixora.ticket.service.MaintenanceTicketService;
import com.fixora.ticket.controller.TicketEvidenceController;
import com.fixora.ticket.controller.TicketReviewController;
import com.fixora.technician.TechnicianWorkspaceController;
import com.fixora.technician.MaintenanceFollowupController;
import java.time.LocalDate;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.mock.web.MockMultipartFile;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class ResidentBackendIntegrationTest {
    @Autowired JdbcTemplate db;
    @Autowired UserRepository users;
    @Autowired MaintenanceTicketService tickets;
    @Autowired ManagerAssetsService assets;
    @Autowired ResidentPortalService resident;
    @Autowired TechnicianWorkspaceController workspace;
    @Autowired MaintenanceFollowupController followup;
    @Autowired TicketEvidenceController evidence;
    @Autowired TicketReviewController reviews;

    @Test
    void verifiesAssetTicketAndResidentConversation() throws Exception {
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

        var techUser = users.findById(technician).orElseThrow();
        var managerUser = users.findById(manager).orElseThrow();
        var residentUser = users.findById(residentId).orElseThrow();
        db.update("UPDATE maintenance_tickets SET ticket_status='ASSIGNED' WHERE id=?", ticket);
        assertThrows(IllegalArgumentException.class,
                () -> workspace.hold(techUser, ticket, new TechnicianWorkspaceController.Hold("Other reason", "")));
        workspace.hold(techUser, ticket, new TechnicianWorkspaceController.Hold("Parts shortage", "Waiting for part"));
        assertEquals("Parts shortage", workspace.holdDetails(techUser, ticket).get("reason"));
        workspace.resume(techUser, ticket);
        followup.request(techUser, ticket, new MaintenanceFollowupController.Part("Seal", 2, "Pump repair"));
        long partId = ((Number) followup.parts(managerUser, "manager", ticket).get(0).get("id")).longValue();
        assertTrue(followup.parts(users.findById(otherManager).orElseThrow(), "manager", ticket).isEmpty());
        followup.decide(managerUser, ticket, partId, new MaintenanceFollowupController.Decision("APPROVED"));
        assertEquals("APPROVED", followup.parts(techUser, "technician", ticket).get(0).get("status"));

        var png = java.util.Base64.getDecoder().decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/ZlkAAAAASUVORK5CYII=");
        var photo = new MockMultipartFile("photo", "repair.png", "image/png", png);
        evidence.upload(techUser, "technician", ticket, photo);
        assertEquals(1, evidence.evidence(managerUser, "manager", ticket).size());
        assertTrue(evidence.evidence(residentUser, "resident", ticket).isEmpty());
        assertThrows(ResponseStatusException.class,
                () -> evidence.evidence(users.findById(otherManager).orElseThrow(), "manager", ticket));

        reviews.submit(techUser, ticket, new TicketReviewController.ReviewForm("Replaced failed part.", null));
        long review = ((Number) reviews.list(managerUser, ticket).get(0).get("id")).longValue();
        reviews.decide(managerUser, ticket, review, new TicketReviewController.ReviewForm("", "APPROVED"));
        resident.rate(residentId, ticket, new ResidentPortalService.Feedback(4, "Repair tested", 5, 4, null, null));
        evidence.upload(residentUser, "resident", ticket, photo);
        resident.reopen(residentId, ticket, "Leak returned.");
        assertEquals("Leak returned.", workspace.reassignments(managerUser).get(0).get("reason"));
        assertEquals(2, evidence.evidence(managerUser, "manager", ticket).size());

        db.update("""
                INSERT INTO technician_property_assignments(technician_id,property_id,manager_id,assignment_status)
                VALUES (?,?,?,'ACCEPTED')
                """, technician, property, manager);
        var tomorrow = LocalDate.now(ZoneId.of("Asia/Colombo")).plusDays(1);
        var leave = new TechnicianWorkspaceController.Leave(property, "PERSONAL", tomorrow, tomorrow.plusDays(1), "Personal leave.");
        long requestId = workspace.requestLeave(techUser, leave).get("id");
        var document = new MockMultipartFile("document", "leave.png", "image/png", png);
        followup.upload(techUser, requestId, document);
        assertArrayEquals(png, followup.download(managerUser, "manager", requestId).getBody());
        assertThrows(ResponseStatusException.class,
                () -> followup.download(users.findById(otherManager).orElseThrow(), "manager", requestId));
        assertThrows(ResponseStatusException.class, () -> workspace.requestLeave(techUser, leave));
        workspace.decideLeave(managerUser, requestId, new TechnicianWorkspaceController.Decision("APPROVED"));
        assertEquals("APPROVED", workspace.leave(techUser).get(0).get("status"));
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
