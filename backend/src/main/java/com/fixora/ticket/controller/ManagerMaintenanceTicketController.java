package com.fixora.ticket.controller;

import com.fixora.ticket.dto.AssignTicketRequest;
import com.fixora.entity.User;

import com.fixora.ticket.dto.AssignableTechnicianResponse;
import com.fixora.ticket.dto.MaintenanceTicketResponse;

import com.fixora.ticket.service.ManagerMaintenanceTicketService;
import com.fixora.ticket.service.TicketActivityService.Activity;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;

import org.springframework.web.bind.annotation.*;

import java.util.List;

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
            @RequestBody AssignTicketRequest request) {

        User manager = (User) authentication.getPrincipal();

        return ticketService.assignTechnician(
                manager,
                ticketId,
                request
        );
    }
    @GetMapping("/{ticketId}")
    public MaintenanceTicketResponse getTicket(Authentication auth, @PathVariable Long ticketId) {
        return ticketService.getTicket((User) auth.getPrincipal(), ticketId);
    }

    @GetMapping("/{ticketId}/activity")
    public List<Activity> activity(
            Authentication auth, @PathVariable Long ticketId) {
        return ticketService.getActivity((User) auth.getPrincipal(), ticketId);
    }

    @PatchMapping("/{ticketId}/close")
    public MaintenanceTicketResponse closeTicket(Authentication auth, @PathVariable Long ticketId) {
        return ticketService.closeTicket((User) auth.getPrincipal(), ticketId);
    }

    @DeleteMapping("/{ticketId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void archiveTicket(Authentication auth, @PathVariable Long ticketId) {
        ticketService.archiveTicket((User) auth.getPrincipal(), ticketId);
    }
}
