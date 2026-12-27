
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
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import com.fixora.property.ManagerPropertyRepository;
import com.fixora.ticket.dto.AssignTicketRequest;

@Service
public class ManagerMaintenanceTicketService {
    private final TicketActivityService activity;

    private final JdbcTemplate jdbc;
    private final ManagerPropertyRepository managerProperties;
    private final MaintenanceTicketRepository ticketRepository;

    private final TechnicianAssignmentRepository assignmentRepository;

    private final TechnicianProfileRepository profileRepository;

    private final MaintenanceNotificationRepository notificationRepository;

    public ManagerMaintenanceTicketService(
            JdbcTemplate jdbc,
            ManagerPropertyRepository managerProperties,
            MaintenanceTicketRepository ticketRepository,
            TechnicianAssignmentRepository assignmentRepository,
            TechnicianProfileRepository profileRepository,
            MaintenanceNotificationRepository notificationRepository, TicketActivityService activity) {
        this.activity = activity;

        this.jdbc = jdbc;
        this.managerProperties = managerProperties;
        this.ticketRepository = ticketRepository;
        this.assignmentRepository = assignmentRepository;
        this.profileRepository = profileRepository;
        this.notificationRepository = notificationRepository;
    }

    // -----------------------------------------
    // MANAGER: GET ALL OWN MAINTENANCE TICKETS
    // -----------------------------------------

    @Transactional(readOnly = true)
    public List<MaintenanceTicketResponse> getManagerTickets(
            User manager) {

        requireManager(manager);

        return ticketRepository
                .findByManagerIdAndArchivedAtIsNullOrderByCreatedAtDesc(manager.getId())
                .stream()
                .filter(ticket -> managesProperty(manager, ticket))
                .map(ticket -> new MaintenanceTicketResponse(ticket, true))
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

        if (!isOpenWork(ticket)) {

            throw new IllegalArgumentException(
                    "This ticket is closed."
            );
        }

        List<TechnicianPropertyAssignment> assignments =
                assignmentRepository
                        .findByManagerIdAndPropertyIdAndAssignmentStatus(
                                manager.getId(),
                                ticket.getProperty().getId(),
                                "ACCEPTED"
                        );

        List<Long> previousTechnicians = jdbc.queryForList("""
                SELECT previous_technician_id FROM repair_reassignment_requests
                WHERE ticket_id=? AND assigned_at IS NULL AND previous_technician_id IS NOT NULL
                """, Long.class, ticketId);
        return assignments.stream()
                .filter(assignment -> !previousTechnicians.contains(assignment.getTechnician().getId()))
                .filter(assignment -> isAvailable(assignment.getTechnician()))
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
            AssignTicketRequest request) {

        requireManager(manager);

        validateAssignment(request);
        Long technicianId = request.technicianId();

        if (technicianId == null || technicianId <= 0) {

            throw new IllegalArgumentException(
                    "Technician ID is required."
            );
        }

        MaintenanceTicket ticket = lockManagerTicket(manager, ticketId);

        if (!isOpenWork(ticket)) {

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

        if (!isAvailable(technician)) {
            throw new IllegalArgumentException("This technician is unavailable.");
        }
        if (Boolean.TRUE.equals(jdbc.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM technician_leave_requests
                 WHERE technician_id=? AND status='APPROVED' AND starts_on<=?
                   AND ends_on>=(now() AT TIME ZONE 'Asia/Colombo')::date)
                """, Boolean.class, technicianId, request.dueDate()))) {
            throw new IllegalArgumentException("The technician has approved leave before the due date.");
        }
        if (Boolean.TRUE.equals(jdbc.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM repair_reassignment_requests
                 WHERE ticket_id=? AND assigned_at IS NULL AND previous_technician_id=?)
                """, Boolean.class, ticketId, technicianId))) {
            throw new IllegalArgumentException("Choose a different technician for the unresolved repair.");
        }

        ticket.setDueDate(request.dueDate());
        ticket.setPriority(request.priority());
        ticket.setEstimatedMinutes(request.estimatedMinutes());
        ticket.setAssignmentNote(request.note() == null ? null : request.note().trim());
        // Reassigning a ticket releases its earlier worklist reservation.
        jdbc.update("UPDATE technician_time_slots SET ticket_id = NULL WHERE ticket_id = ?", ticketId);

        String action = ticket.getTechnician() == null ? "Assigned to " : "Reassigned to ";
        ticket.setTechnician(technician);

        ticket.setTicketStatus("ASSIGNED");

        // Clear previous rejection reason after reassignment.

        ticket.setRejectionReason(null);

        MaintenanceTicket savedTicket =
                ticketRepository.save(ticket);
        activity.record(ticketId, manager.getId(), action + technician.getFirstName() + " " + technician.getLastName());
        jdbc.update("UPDATE maintenance_tickets SET hold_reason=NULL,hold_notes=NULL,held_at=NULL WHERE id=?", ticketId);
        if (jdbc.update("UPDATE repair_reassignment_requests SET assigned_at=now() WHERE ticket_id=? AND assigned_at IS NULL", ticketId) > 0) {
            jdbc.update("""
                    INSERT INTO notifications(user_id,ticket_id,title,message,notification_type)
                    SELECT resident_id,id,'Repair reassigned',title,'MAINTENANCE_TECHNICIAN_UPDATE'
                    FROM maintenance_tickets WHERE id=?
                    """, ticketId);
        }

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

        return new MaintenanceTicketResponse(savedTicket, true);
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

        if (ticket.getArchivedAt() != null || !ticket.getManager().getId().equals(manager.getId())
                || !managesProperty(manager, ticket)) {

            throw new IllegalArgumentException(
                    "Maintenance ticket not found."
            );
        }

        return ticket;
    }

    // -----------------------------------------
    // MANAGER ROLE VALIDATION
    // -----------------------------------------

    private void requireManager(User manager) {

        boolean hasRole = manager.getRoles()
                .stream()
                .map(Role::getRoleName)
                .anyMatch("PROPERTY_MANAGER"::equals);

        if (!hasRole || !manager.isActive() || !"ACTIVE".equals(manager.getAccountStatus())) {

            throw new IllegalArgumentException(
                    "Only property managers can manage maintenance tickets."
            );
        }
    }

    @Transactional(readOnly = true)
    public MaintenanceTicketResponse getTicket(User manager, Long id) {
        requireManager(manager);
        return new MaintenanceTicketResponse(getManagerTicket(manager, id), true);
    }

    @Transactional(readOnly = true)
    public List<TicketActivityService.Activity> getActivity(User manager, Long id) {
        requireManager(manager);
        getManagerTicket(manager, id);
        return activity.list(id);
    }

    @Transactional
    public MaintenanceTicketResponse closeTicket(User manager, Long id) {
        MaintenanceTicket ticket = lockManagerTicket(manager, id);
        if (!isOpenWork(ticket)) throw new IllegalArgumentException("This ticket is already closed.");
        ticket.setTicketStatus("CANCELLED");
        activity.record(id, manager.getId(), "Closed the ticket");
        return new MaintenanceTicketResponse(ticket, true);
    }

    @Transactional
    public void archiveTicket(User manager, Long id) {
        MaintenanceTicket ticket = lockManagerTicket(manager, id);
        if ("PENDING_REVIEW".equals(ticket.getTicketStatus())) {
            throw new IllegalArgumentException("Review the technician's submission before archiving this ticket.");
        }
        if (isOpenWork(ticket)) ticket.setTicketStatus("CANCELLED");
        ticket.setArchivedAt(Instant.now());
        activity.record(id, manager.getId(), "Archived the ticket");
    }

    private MaintenanceTicket lockManagerTicket(User manager, Long id) {
        requireManager(manager);
        MaintenanceTicket ticket = ticketRepository.findByIdAndManagerIdAndArchivedAtIsNull(id, manager.getId())
                .orElseThrow(() -> new IllegalArgumentException("Maintenance ticket not found."));
        if (!managesProperty(manager, ticket)) throw new IllegalArgumentException("Maintenance ticket not found.");
        return ticket;
    }

    private boolean managesProperty(User manager, MaintenanceTicket ticket) {
        return managerProperties.existsByManagerIdAndPropertyId(manager.getId(), ticket.getProperty().getId());
    }

    private boolean isOpenWork(MaintenanceTicket ticket) {
        return List.of("OPEN", "ASSIGNED", "IN_PROGRESS", "ON_HOLD").contains(ticket.getTicketStatus());
    }

    private boolean isAvailable(User technician) {
        return technician.isActive() && "ACTIVE".equals(technician.getAccountStatus())
                && profileRepository.findByUserId(technician.getId()).map(TechnicianProfile::isAvailable).orElse(false);
    }

    private void validateAssignment(AssignTicketRequest request) {
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Colombo"));
        if (request.dueDate() == null || request.dueDate().isBefore(today)) {
            throw new IllegalArgumentException("Due date must be today or later in Sri Lanka.");
        }
        if (request.priority() == null || !List.of("LOW", "MEDIUM", "HIGH", "URGENT").contains(request.priority())) {
            throw new IllegalArgumentException("Choose a valid priority.");
        }
        if (request.estimatedMinutes() == null || !List.of(60, 120, 240, 1440, 2880).contains(request.estimatedMinutes())) {
            throw new IllegalArgumentException("Choose a valid estimated duration.");
        }
        if (request.note() != null && request.note().length() > 1000) {
            throw new IllegalArgumentException("Assignment notes must be 1,000 characters or less.");
        }
    }
}
