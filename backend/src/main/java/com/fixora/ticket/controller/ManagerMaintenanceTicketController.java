
package com.fixora.ticket.controller;

import com.fixora.entity.User;

import com.fixora.ticket.dto.AssignableTechnicianResponse;
import com.fixora.ticket.dto.MaintenanceTicketResponse;
import com.fixora.ticket.dto.TicketActivityResponse;

import com.fixora.ticket.service.ManagerMaintenanceTicketService;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/manager/maintenance-tickets")
public class ManagerMaintenanceTicketController {

    private final ManagerMaintenanceTicketService ticketService;

    public ManagerMaintenanceTicketController(
            ManagerMaintenanceTicketService ticketService) {

        this.ticketService = ticketService;
    }

    // Manager: View own maintenance tickets

    @GetMapping
    public List<MaintenanceTicketResponse> getManagerTickets(
            Authentication authentication) {

        User manager = (User) authentication.getPrincipal();

        return ticketService.getManagerTickets(manager);
    }

    // Manager: View technicians available for a ticket

    @GetMapping("/{ticketId}/technicians")
    public List<AssignableTechnicianResponse> getAvailableTechnicians(
            Authentication authentication,
            @PathVariable Long ticketId) {

        User manager = (User) authentication.getPrincipal();

        return ticketService.getAvailableTechnicians(
                manager,
                ticketId
        );
    }

    // Manager: Assign technician to a ticket

    @PatchMapping("/{ticketId}/assign")
    public MaintenanceTicketResponse assignTechnician(
            Authentication authentication,
            @PathVariable Long ticketId,
            @RequestBody Map<String, Long> request) {

        User manager = (User) authentication.getPrincipal();

        Long technicianId = request.get("technicianId");

        return ticketService.assignTechnician(
                manager,
                ticketId,
                technicianId
        );
    }

    // Manager: View ticket activity history

    @GetMapping("/{ticketId}/history")
    public List<TicketActivityResponse> getTicketHistory(
            Authentication authentication,
            @PathVariable Long ticketId) {

        User manager = (User) authentication.getPrincipal();

        return ticketService.getTicketHistory(
                manager,
                ticketId
        );
    }
}
