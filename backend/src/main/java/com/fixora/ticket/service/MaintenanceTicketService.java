package com.fixora.ticket.service;

import com.fixora.entity.Role;
import com.fixora.entity.User;

import com.fixora.property.ManagerProperty;
import com.fixora.property.ManagerPropertyRepository;
import com.fixora.property.Property;
import com.fixora.property.Unit;
import com.fixora.property.UnitRepository;

import com.fixora.resident.ResidentProperty;
import com.fixora.resident.ResidentPropertyRepository;

import com.fixora.ticket.dto.MaintenanceTicketResponse;
import com.fixora.ticket.entity.MaintenanceNotification;
import com.fixora.ticket.entity.MaintenanceTicket;

import com.fixora.ticket.repository.MaintenanceNotificationRepository;
import com.fixora.ticket.repository.MaintenanceTicketRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.UUID;

@Service
public class MaintenanceTicketService {
    private final TicketActivityService activity;
    private final org.springframework.jdbc.core.JdbcTemplate jdbc;

    private final MaintenanceTicketRepository ticketRepository;
    private final MaintenanceNotificationRepository notificationRepository;

    private final ResidentPropertyRepository residentPropertyRepository;
    private final ManagerPropertyRepository managerPropertyRepository;
    private final UnitRepository unitRepository;

    @Value("${fixora.upload.ticket-dir:uploads/maintenance-tickets}")
    private String uploadDirectory;

    public List<String> availableCategories(User resident) {
        requireRole(resident, "RESIDENT");
        return jdbc.queryForList("SELECT name FROM maintenance_categories WHERE active ORDER BY lower(name)", String.class);
    }

    public MaintenanceTicketService(
            MaintenanceTicketRepository ticketRepository,
            MaintenanceNotificationRepository notificationRepository,
            ResidentPropertyRepository residentPropertyRepository,
            ManagerPropertyRepository managerPropertyRepository,
            UnitRepository unitRepository, TicketActivityService activity, org.springframework.jdbc.core.JdbcTemplate jdbc) {
        this.activity = activity;
        this.jdbc = jdbc;

        this.ticketRepository = ticketRepository;
        this.notificationRepository = notificationRepository;
        this.residentPropertyRepository = residentPropertyRepository;
        this.managerPropertyRepository = managerPropertyRepository;
        this.unitRepository = unitRepository;
    }

    @Transactional
    public MaintenanceTicketResponse createTicket(
            User resident,
            Long propertyId,
            Long unitId,
            String title,
            String category,
            String description,
            String priority,
            MultipartFile photo) {

        requireRole(resident, "RESIDENT");

        if (title == null || title.isBlank()
                || category == null || category.isBlank()
                || description == null || description.isBlank()) {

            throw new IllegalArgumentException(
                    "Title, category and description are required."
            );
        }

        if (title.length() > 150) {
            throw new IllegalArgumentException(
                    "Title cannot exceed 150 characters."
            );
        }
        if (category.strip().length() > 50 || description.strip().length() > 4000) {
            throw new IllegalArgumentException("Use at most 50 characters for the category and 4,000 for the description.");
        }
        if (propertyId == null || propertyId <= 0 || unitId == null || unitId <= 0) {
            throw new IllegalArgumentException("Choose an approved property and room.");
        }
        List<String> matchingCategories = jdbc.queryForList("""
                SELECT name FROM maintenance_categories WHERE active AND lower(name)=lower(?)
                """, String.class, category.strip());
        if (matchingCategories.isEmpty()) throw new IllegalArgumentException("Choose an available maintenance category.");
        category = matchingCategories.get(0);

        if (priority == null || priority.isBlank()) {
            priority = "MEDIUM";
        }

        priority = priority.strip().toUpperCase(java.util.Locale.ROOT);

        if (!List.of("LOW", "MEDIUM", "HIGH", "URGENT")
                .contains(priority)) {

            throw new IllegalArgumentException(
                    "Invalid priority."
            );
        }

        // Verify resident's approved property and unit.

        ResidentProperty residentProperty =
                residentPropertyRepository
                        .findByResidentIdAndPropertyIdAndUnitIdAndApplicationStatus(
                                resident.getId(),
                                propertyId,
                                unitId,
                                "APPROVED"
                        )
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "You are not approved for this property and unit."
                                )
                        );

        Property property = residentProperty.getProperty();

        Unit unit = unitRepository.findById(unitId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Unit not found.")
                );

        // Find the manager responsible for this property.

        List<ManagerProperty> managerProperties =
                managerPropertyRepository.findByPropertyId(propertyId);

        if (managerProperties.isEmpty()) {
            throw new IllegalArgumentException(
                    "No property manager is assigned to this property."
            );
        }

        // Use the manager linked to this property.
        // If multiple managers are linked, the first association is used.
        User manager = managerProperties.get(0).getManager();

        // Save uploaded photo.

        String photoPath = null;

        if (photo != null && !photo.isEmpty()) {

            if (photo.getSize() > 5 * 1024 * 1024) {
                throw new IllegalArgumentException(
                        "Photo size cannot exceed 5MB."
                );
            }

            String contentType = photo.getContentType();

            if (contentType == null ||
                    !List.of("image/jpeg", "image/png", "image/jpg")
                            .contains(contentType.toLowerCase())) {

                throw new IllegalArgumentException(
                        "Only JPG and PNG images are allowed."
                );
            }

            try {

                Path directory = Paths.get(uploadDirectory)
                        .toAbsolutePath()
                        .normalize();

                Files.createDirectories(directory);

                String extension = contentType.equalsIgnoreCase("image/png")
                        ? ".png"
                        : ".jpg";

                String fileName = UUID.randomUUID() + extension;

                Path destination = directory.resolve(fileName);

                Files.copy(photo.getInputStream(), destination);

                photoPath = destination.toString();

            } catch (IOException exception) {

                throw new IllegalArgumentException(
                        "Could not upload maintenance photo."
                );
            }
        }

        // Create ticket.

        MaintenanceTicket ticket = new MaintenanceTicket();

        ticket.setResident(resident);
        ticket.setManager(manager);
        ticket.setProperty(property);
        ticket.setUnit(unit);

        ticket.setTitle(title.trim());
        ticket.setCategory(category.trim());
        ticket.setDescription(description.trim());
        ticket.setPriority(priority);

        ticket.setPhotoPath(photoPath);
        ticket.setTicketStatus("OPEN");

        MaintenanceTicket savedTicket =
                ticketRepository.save(ticket);
        activity.record(savedTicket.getId(), resident.getId(), "Reported the issue");

        // Create manager notification.

        MaintenanceNotification notification =
                new MaintenanceNotification();

        notification.setUser(manager);
        notification.setTicket(savedTicket);

        notification.setTitle("New Maintenance Ticket");

        notification.setMessage(
                resident.getFirstName()
                + " "
                + resident.getLastName()
                + " submitted a new maintenance request: "
                + savedTicket.getTitle()
        );

        notification.setNotificationType("MAINTENANCE_TICKET");

        notificationRepository.save(notification);

        return new MaintenanceTicketResponse(savedTicket);
    }

    private void requireRole(User user, String expectedRole) {

        boolean hasRole = user.getRoles()
                .stream()
                .map(Role::getRoleName)
                .anyMatch(expectedRole::equals);

        if (!hasRole) {
            throw new IllegalArgumentException(
                    "You are not authorized to create maintenance tickets."
            );
        }
    }

    @Transactional(readOnly = true)
    public List<MaintenanceTicketResponse> getResidentTickets(User resident) {

        requireRole(resident, "RESIDENT");

        return ticketRepository
                .findByResidentIdOrderByCreatedAtDesc(resident.getId())
                .stream()
                .map(MaintenanceTicketResponse::new)
                .toList();
    }
}
