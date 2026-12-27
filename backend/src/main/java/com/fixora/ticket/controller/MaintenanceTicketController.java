package com.fixora.ticket.controller;

import com.fixora.entity.User;

import com.fixora.ticket.dto.MaintenanceTicketResponse;
import com.fixora.ticket.service.MaintenanceTicketService;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api")
public class MaintenanceTicketController {

    private final MaintenanceTicketService ticketService;

    public MaintenanceTicketController(
            MaintenanceTicketService ticketService) {

        this.ticketService = ticketService;
    }

    // Resident: Create maintenance ticket

    @GetMapping("/resident/maintenance-tickets/categories")
    public List<String> categories(Authentication authentication) {
        return ticketService.availableCategories((User) authentication.getPrincipal());
    }

    @PostMapping(
            value = "/resident/maintenance-tickets",
            consumes = "multipart/form-data"
    )
    @ResponseStatus(HttpStatus.CREATED)
    public MaintenanceTicketResponse createTicket(

            Authentication authentication,

            @RequestParam Long propertyId,

            @RequestParam Long unitId,

            @RequestParam String title,

            @RequestParam String category,

            @RequestParam String description,

            @RequestParam(required = false) String priority,
            @RequestParam(defaultValue = "false") boolean allowSimilar,

            @RequestParam(required = false) MultipartFile photo) {

        User resident = (User) authentication.getPrincipal();

        return ticketService.createTicket(
                resident,
                propertyId,
                unitId,
                title,
                category,
                description,
                priority,
                photo,
                allowSimilar
        );
    }

    @GetMapping("/resident/maintenance-tickets/similar")
    public List<MaintenanceTicketService.SimilarTicket> similar(Authentication authentication,
                                                               @RequestParam long unitId, @RequestParam String title) {
        return ticketService.similarTickets((User) authentication.getPrincipal(), unitId, title);
    }

    // Resident: View own tickets

    @GetMapping("/resident/maintenance-tickets")
    public List<MaintenanceTicketResponse> getMyTickets(
            Authentication authentication) {

        User resident = (User) authentication.getPrincipal();

        return ticketService.getResidentTickets(resident);
    }
}
