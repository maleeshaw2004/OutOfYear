
package com.fixora.ticket.service;

import com.fixora.entity.Role;
import com.fixora.entity.User;

import com.fixora.technician.TechnicianAssignmentRepository;
import com.fixora.technician.TechnicianProfile;
import com.fixora.technician.TechnicianProfileRepository;
import com.fixora.technician.TechnicianPropertyAssignment;

import com.fixora.ticket.dto.AssignableTechnicianResponse;
import com.fixora.ticket.dto.MaintenanceTicketResponse;

import com.fixora.ticket.entity.MaintenanceNotification;
import com.fixora.ticket.entity.MaintenanceTicket;

import com.fixora.ticket.repository.MaintenanceNotificationRepository;
import com.fixora.ticket.repository.MaintenanceTicketRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fixora.ticket.dto.TicketActivityResponse;
import com.fixora.ticket.entity.TicketActivity;

import java.util.List;

@Service
public class ManagerMaintenanceTicketService {

    private final MaintenanceTicketRepository ticketRepository;

    private final TechnicianAssignmentRepository assignmentRepository;

    private final TechnicianProfileRepository profileRepository;

    private final MaintenanceNotificationRepository notificationRepository;

    // Ticket activity service
    private final TicketActivityService ticketActivityService;

    public ManagerMaintenanceTicketService(
            MaintenanceTicketRepository ticketRepository,
            TechnicianAssignmentRepository assignmentRepository,
            TechnicianProfileRepository profileRepository,
            MaintenanceNotificationRepository notificationRepository,
            TicketActivityService ticketActivityService) {

        this.ticketRepository = ticketRepository;
        this.assignmentRepository = assignmentRepository;
        this.profileRepository = profileRepository;
        this.notificationRepository = notificationRepository;
        this.ticketActivityService = ticketActivityService;
    }

    // -----------------------------------------
    // MANAGER: GET ALL OWN MAINTENANCE TICKETS
    // -----------------------------------------

    @Transactional(readOnly = true)
    public List<MaintenanceTicketResponse> getManagerTickets(
            User manager) {

        requireManager(manager);

        return ticketRepository
                .findByManagerIdOrderByCreatedAtDesc(manager.getId())
                .stream()
                .map(MaintenanceTicketResponse::new)
                .toList();
    }

    // -----------------------------------------
    // MANAGER: GET AVAILABLE TECHNICIANS
    // -----------------------------------------

    @Transactional(readOnly = true)
    public List<AssignableTechnicianResponse> getAvailableTechnicians(
            User manager,
            Long ticketId) {

        requireManager(manager);

        MaintenanceTicket ticket = getManagerTicket(
                manager,
                ticketId
        );

        if (!"OPEN".equals(ticket.getTicketStatus())) {

            throw new IllegalArgumentException(
                    "Technicians can only be selected for OPEN tickets."
            );
        }

        List<TechnicianPropertyAssignment> assignments =
                assignmentRepository
                        .findByManagerIdAndPropertyIdAndAssignmentStatus(
                                manager.getId(),
                                ticket.getProperty().getId(),
                                "ACCEPTED"
                        );

        return assignments.stream()
                .map(assignment -> {

                    User technician = assignment.getTechnician();

                    TechnicianProfile profile =
                            profileRepository.findByUserId(
                                    technician.getId()
                            ).orElseThrow(() ->
                                    new IllegalArgumentException(
                                            "Technician profile not found."
                                    )
                            );

                    return new AssignableTechnicianResponse(
                            technician.getId(),
                            technician.getFirstName(),
                            technician.getLastName(),
                            technician.getUsername(),
                            technician.getPhone(),
                            profile.getSpecialization(),
                            profile.getExperienceYears()
                    );
                })
                .toList();
    }

    // -----------------------------------------
    // MANAGER: ASSIGN TECHNICIAN TO TICKET
    // -----------------------------------------

    @Transactional
    public MaintenanceTicketResponse assignTechnician(
            User manager,
            Long ticketId,
            Long technicianId) {

        requireManager(manager);

        if (technicianId == null) {

            throw new IllegalArgumentException(
                    "Technician ID is required."
            );
        }

        MaintenanceTicket ticket = getManagerTicket(
                manager,
                ticketId
        );

        if (!"OPEN".equals(ticket.getTicketStatus())) {

            throw new IllegalArgumentException(
                    "This ticket is not available for assignment."
            );
        }

        List<TechnicianPropertyAssignment> assignments =
                assignmentRepository
                        .findByManagerIdAndPropertyIdAndAssignmentStatus(
                                manager.getId(),
                                ticket.getProperty().getId(),
                                "ACCEPTED"
                        );

        TechnicianPropertyAssignment selectedAssignment =
                assignments.stream()
                        .filter(assignment ->
                                assignment.getTechnician().getId()
                                        .equals(technicianId)
                        )
                        .findFirst()
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "This technician is not assigned and accepted for this property."
                                )
                        );

        User technician = selectedAssignment.getTechnician();

        // Assign technician to ticket.

        ticket.setTechnician(technician);

        ticket.setTicketStatus("ASSIGNED");

        // Clear previous rejection reason after reassignment.

        ticket.setRejectionReason(null);

        MaintenanceTicket savedTicket =
                ticketRepository.save(ticket);

        // Record ticket activity.

        ticketActivityService.recordActivity(
                savedTicket,
                manager,
                "Assigned technician: "
                        + technician.getFirstName()
                        + " "
                        + technician.getLastName()
        );

        // Notify technician.

        MaintenanceNotification notification =
                new MaintenanceNotification();

        notification.setUser(technician);
        notification.setTicket(savedTicket);

        notification.setTitle("New Maintenance Ticket Assigned");

        notification.setMessage(
                "You have been assigned maintenance ticket #"
                + savedTicket.getId()
                + ": "
                + savedTicket.getTitle()
        );

        notification.setNotificationType(
                "MAINTENANCE_TICKET_ASSIGNED"
        );

        notificationRepository.save(notification);

        return new MaintenanceTicketResponse(savedTicket);
    }

    // -----------------------------------------
    // GET MANAGER'S OWN TICKET
    // -----------------------------------------

    private MaintenanceTicket getManagerTicket(
            User manager,
            Long ticketId) {

        MaintenanceTicket ticket =
                ticketRepository.findById(ticketId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Maintenance ticket not found."
                                )
                        );

        if (!ticket.getManager().getId().equals(manager.getId())) {

            throw new IllegalArgumentException(
                    "You are not authorized to access this ticket."
            );
        }

        return ticket;
    }

// -----------------------------------------
// MANAGER: VIEW TICKET ACTIVITY HISTORY
// -----------------------------------------

@Transactional(readOnly = true)
public List<TicketActivityResponse> getTicketHistory(
        User manager,
        Long ticketId) {

    requireManager(manager);

    // Verify that this ticket belongs to this manager.
    getManagerTicket(manager, ticketId);

    return ticketActivityService
            .getTicketActivities(ticketId)
            .stream()
            .map(TicketActivityResponse::new)
            .toList();
}


    // -----------------------------------------
    // MANAGER ROLE VALIDATION
    // -----------------------------------------

    private void requireManager(User manager) {

        boolean hasRole = manager.getRoles()
                .stream()
                .map(Role::getRoleName)
                .anyMatch("PROPERTY_MANAGER"::equals);

        if (!hasRole) {

            throw new IllegalArgumentException(
                    "Only property managers can manage maintenance tickets."
            );
        }
    }
}
