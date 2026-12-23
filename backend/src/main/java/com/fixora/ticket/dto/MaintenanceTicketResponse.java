package com.fixora.ticket.dto;

import com.fixora.ticket.entity.MaintenanceTicket;

import java.time.LocalDateTime;

public class MaintenanceTicketResponse {

    private Long id;

    private String title;
    private String category;
    private String description;
    private String priority;
    private String ticketStatus;
    private String photoPath;

    private String rejectionReason;

    private Long residentId;
    private String residentName;

    private Long managerId;

    private Long propertyId;
    private String propertyName;

    private Long unitId;
    private String unitNumber;

    private Long technicianId;
    private String technicianName;

    private LocalDateTime createdAt;

    public MaintenanceTicketResponse(MaintenanceTicket ticket) {

        this.id = ticket.getId();

        this.title = ticket.getTitle();
        this.category = ticket.getCategory();
        this.description = ticket.getDescription();
        this.priority = ticket.getPriority();
        this.ticketStatus = ticket.getTicketStatus();
        this.photoPath = ticket.getPhotoPath();

        this.rejectionReason = ticket.getRejectionReason();

        this.residentId = ticket.getResident().getId();

        this.residentName =
                ticket.getResident().getFirstName()
                + " "
                + ticket.getResident().getLastName();

        this.managerId = ticket.getManager().getId();

        this.propertyId = ticket.getProperty().getId();
        this.propertyName = ticket.getProperty().getPropertyName();

        this.unitId = ticket.getUnit().getId();
        this.unitNumber = ticket.getUnit().getUnitNumber();

        if (ticket.getTechnician() != null) {

            this.technicianId = ticket.getTechnician().getId();

            this.technicianName =
                    ticket.getTechnician().getFirstName()
                    + " "
                    + ticket.getTechnician().getLastName();
        }

        this.createdAt = ticket.getCreatedAt();
    }

    public Long getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getCategory() {
        return category;
    }

    public String getDescription() {
        return description;
    }

    public String getPriority() {
        return priority;
    }

    public String getTicketStatus() {
        return ticketStatus;
    }

    public String getPhotoPath() {
        return photoPath;
    }

    public String getRejectionReason() {
        return rejectionReason;
    }

    public Long getResidentId() {
        return residentId;
    }

    public String getResidentName() {
        return residentName;
    }

    public Long getManagerId() {
        return managerId;
    }

    public Long getPropertyId() {
        return propertyId;
    }

    public String getPropertyName() {
        return propertyName;
    }

    public Long getUnitId() {
        return unitId;
    }

    public String getUnitNumber() {
        return unitNumber;
    }

    public Long getTechnicianId() {
        return technicianId;
    }

    public String getTechnicianName() {
        return technicianName;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}