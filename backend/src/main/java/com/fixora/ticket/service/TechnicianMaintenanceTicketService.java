
package com.fixora.ticket.service;

import com.fixora.entity.Role;
import com.fixora.entity.User;

import com.fixora.ticket.dto.TicketActivityResponse;

import com.fixora.ticket.dto.MaintenanceTicketResponse;
import com.fixora.ticket.entity.MaintenanceNotification;
import com.fixora.ticket.entity.MaintenanceTicket;

import com.fixora.ticket.repository.MaintenanceNotificationRepository;
import com.fixora.ticket.repository.MaintenanceTicketRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class TechnicianMaintenanceTicketService {

    private final MaintenanceTicketRepository ticketRepository;
    private final MaintenanceNotificationRepository notificationRepository;
    private final TicketActivityService ticketActivityService;

    public TechnicianMaintenanceTicketService(
            MaintenanceTicketRepository ticketRepository,
            MaintenanceNotificationRepository notificationRepository,
            TicketActivityService ticketActivityService) {

        this.ticketRepository = ticketRepository;
        this.notificationRepository = notificationRepository;
        this.ticketActivityService = ticketActivityService;
    }

    // Technician: View assigned maintenance tickets

    @Transactional(readOnly = true)
    public List<MaintenanceTicketResponse> getMyTickets(User technician) {

        requireTechnician(technician);

        return ticketRepository
                .findByTechnicianIdOrderByCreatedAtDesc(technician.getId())
                .stream()
                .map(MaintenanceTicketResponse::new)
                .toList();
    }


    // Technician: View ticket activity history

    @Transactional(readOnly = true)
    public List<TicketActivityResponse> getTicketHistory(
            User technician,
            Long ticketId) {

        requireTechnician(technician);

        MaintenanceTicket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Maintenance ticket not found."
                        )
                );

        // Verify that this ticket belongs to the technician.

        if (ticket.getTechnician() == null
                || !ticket.getTechnician().getId().equals(technician.getId())) {

            throw new IllegalArgumentException(
                    "You are not assigned to this maintenance ticket."
            );
        }

        return ticketActivityService
                .getTicketActivities(ticketId)
                .stream()
                .map(TicketActivityResponse::new)
                .toList();
    }


    // Technician: Update ticket status

    @Transactional
    public MaintenanceTicketResponse updateTicketStatus(
            User technician,
            Long ticketId,
            String newStatus) {

        requireTechnician(technician);

        if (newStatus == null || newStatus.isBlank()) {
            throw new IllegalArgumentException(
                    "Ticket status is required."
            );
        }

        newStatus = newStatus.trim().toUpperCase();

        if (!List.of("IN_PROGRESS", "COMPLETED").contains(newStatus)) {
            throw new IllegalArgumentException(
                    "Invalid ticket status."
            );
        }

        MaintenanceTicket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Maintenance ticket not found."
                        )
                );

        if (ticket.getTechnician() == null
                || !ticket.getTechnician().getId().equals(technician.getId())) {

            throw new IllegalArgumentException(
                    "You are not assigned to this maintenance ticket."
            );
        }

        String currentStatus = ticket.getTicketStatus();

        if ("IN_PROGRESS".equals(newStatus)) {

            if (!"ASSIGNED".equals(currentStatus)) {
                throw new IllegalArgumentException(
                        "Only ASSIGNED tickets can be started."
                );
            }

        } else if ("COMPLETED".equals(newStatus)) {

            if (!"IN_PROGRESS".equals(currentStatus)) {
                throw new IllegalArgumentException(
                        "Only IN_PROGRESS tickets can be completed."
                );
            }
        }

        ticket.setTicketStatus(newStatus);

        MaintenanceTicket savedTicket = ticketRepository.save(ticket);

        // Record ticket activity.

        String activityDescription =
                "IN_PROGRESS".equals(newStatus)
                        ? "Started maintenance"
                        : "Completed maintenance";

        ticketActivityService.recordActivity(
                savedTicket,
                technician,
                activityDescription
        );

        // Notify manager when ticket status changes.

        MaintenanceNotification notification =
                new MaintenanceNotification();

        notification.setUser(ticket.getManager());
        notification.setTicket(savedTicket);

        if ("IN_PROGRESS".equals(newStatus)) {

            notification.setTitle("Maintenance Started");

            notification.setMessage(
                    "Technician "
                    + technician.getFirstName()
                    + " "
                    + technician.getLastName()
                    + " started maintenance ticket #"
                    + ticket.getId()
                    + ": "
                    + ticket.getTitle()
            );

            notification.setNotificationType(
                    "MAINTENANCE_TICKET_STARTED"
            );

        } else {

            notification.setTitle("Maintenance Completed");

            notification.setMessage(
                    "Technician "
                    + technician.getFirstName()
                    + " "
                    + technician.getLastName()
                    + " completed maintenance ticket #"
                    + ticket.getId()
                    + ": "
                    + ticket.getTitle()
            );

            notification.setNotificationType(
                    "MAINTENANCE_TICKET_COMPLETED"
            );
        }

        notificationRepository.save(notification);

        return new MaintenanceTicketResponse(savedTicket);
    }

    // Technician: Reject assigned maintenance ticket

    @Transactional
    public MaintenanceTicketResponse rejectMaintenanceTicket(
            User technician,
            Long ticketId,
            String rejectionReason) {

        requireTechnician(technician);

        if (rejectionReason == null || rejectionReason.isBlank()) {

            throw new IllegalArgumentException(
                    "Rejection reason is required."
            );
        }

        rejectionReason = rejectionReason.trim();

        if (rejectionReason.length() > 500) {

            throw new IllegalArgumentException(
                    "Rejection reason cannot exceed 500 characters."
            );
        }

        MaintenanceTicket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Maintenance ticket not found."
                        )
                );

        // Verify ticket ownership.

        if (ticket.getTechnician() == null
                || !ticket.getTechnician().getId().equals(technician.getId())) {

            throw new IllegalArgumentException(
                    "You are not assigned to this maintenance ticket."
            );
        }

        // Only ASSIGNED tickets can be rejected.

        if (!"ASSIGNED".equals(ticket.getTicketStatus())) {

            throw new IllegalArgumentException(
                    "Only ASSIGNED tickets can be rejected."
            );
        }

        // Save rejection information.

        ticket.setRejectionReason(rejectionReason);

        // Remove technician assignment.

        ticket.setTechnician(null);

        // Return ticket to OPEN status.

        ticket.setTicketStatus("OPEN");

        MaintenanceTicket savedTicket =
                ticketRepository.save(ticket);

        // Record rejection activity.

        ticketActivityService.recordActivity(
                savedTicket,
                technician,
                "Rejected ticket: " + rejectionReason
        );

        // Notify manager.

        MaintenanceNotification notification =
                new MaintenanceNotification();

        notification.setUser(ticket.getManager());

        notification.setTicket(savedTicket);

        notification.setTitle("Maintenance Ticket Rejected");

        notification.setMessage(
                "Technician "
                + technician.getFirstName()
                + " "
                + technician.getLastName()
                + " rejected maintenance ticket #"
                + ticket.getId()
                + ". Reason: "
                + rejectionReason
        );

        notification.setNotificationType(
                "MAINTENANCE_TICKET_REJECTED"
        );

        notificationRepository.save(notification);

        return new MaintenanceTicketResponse(savedTicket);
    }

    // Validate technician role.

    private void requireTechnician(User technician) {

        boolean hasRole = technician.getRoles()
                .stream()
                .map(Role::getRoleName)
                .anyMatch("TECHNICIAN"::equals);

        if (!hasRole) {
            throw new IllegalArgumentException(
                    "Only technicians can access this resource."
            );
        }
    }
}
