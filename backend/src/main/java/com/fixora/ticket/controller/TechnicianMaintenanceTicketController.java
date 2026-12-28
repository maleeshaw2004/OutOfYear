package com.fixora.ticket.controller;

import com.fixora.entity.User;
import com.fixora.resident.ResidentPortalService;

import com.fixora.ticket.dto.MaintenanceTicketResponse;
import com.fixora.ticket.service.TechnicianMaintenanceTicketService;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;

import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/technician/maintenance-tickets")
public class TechnicianMaintenanceTicketController {

    private final TechnicianMaintenanceTicketService ticketService;
    private final ResidentPortalService conversations;

    public TechnicianMaintenanceTicketController(
            TechnicianMaintenanceTicketService ticketService, ResidentPortalService conversations) {

        this.ticketService = ticketService;
        this.conversations = conversations;
    }

    // Technician: View assigned maintenance tickets

    @GetMapping
    public List<MaintenanceTicketResponse> getMyTickets(
            Authentication authentication) {

        User technician = (User) authentication.getPrincipal();

        return ticketService.getMyTickets(technician);
    }

    // Technician: Update maintenance ticket status

    @PatchMapping("/{ticketId}/status")
    public MaintenanceTicketResponse updateTicketStatus(
            Authentication authentication,
            @PathVariable Long ticketId,
            @RequestBody Map<String, String> request) {

        User technician = (User) authentication.getPrincipal();

        String status = request.get("status");

        return ticketService.updateTicketStatus(
                technician,
                ticketId,
                status
        );
    }

    // Technician: Reject maintenance ticket

    @PatchMapping("/{ticketId}/reject")
    public MaintenanceTicketResponse rejectMaintenanceTicket(
            Authentication authentication,
            @PathVariable Long ticketId,
            @RequestBody Map<String, String> request) {

        User technician = (User) authentication.getPrincipal();

        String rejectionReason =
                request.get("rejectionReason");

        return ticketService.rejectMaintenanceTicket(
                technician,
                ticketId,
                rejectionReason
        );
    }
    @GetMapping("/{ticketId}/comments")
    public List<Map<String, Object>> comments(Authentication auth, @PathVariable long ticketId) {
        return conversations.technicianComments(((User) auth.getPrincipal()).getId(), ticketId);
    }

    @PostMapping("/{ticketId}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    public void reply(Authentication auth, @PathVariable long ticketId, @RequestBody Reply request) {
        conversations.reply(((User) auth.getPrincipal()).getId(), ticketId, request.message());
    }

    public record Reply(String message) {}
}
