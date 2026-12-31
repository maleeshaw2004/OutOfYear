package com.fixora.ticket.controller;

import com.fixora.entity.User;

import com.fixora.ticket.dto.TicketActivityResponse;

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

    public TechnicianMaintenanceTicketController(
            TechnicianMaintenanceTicketService ticketService) {

        this.ticketService = ticketService;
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

  
    // Technician: View ticket activity history

    @GetMapping("/{ticketId}/history")
    public List<TicketActivityResponse> getTicketHistory(
            Authentication authentication,
            @PathVariable Long ticketId) {

        User technician = (User) authentication.getPrincipal();

        return ticketService.getTicketHistory(
                technician,
                ticketId
        );
    }

}