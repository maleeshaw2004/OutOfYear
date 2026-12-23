package com.fixora.dto;

import java.time.LocalDateTime;

public class TechnicianAssignmentResponse {

    private Long assignmentId;

    private Long technicianId;

    private String technicianName;

    private String username;

    private String email;

    private String specialization;

    private String qualification;

    private Integer experienceYears;

    private Long propertyId;

    private String propertyName;

    private Long managerId;

    private String managerName;

    private String status;

    private LocalDateTime assignedAt;

    private LocalDateTime respondedAt;

    private String rejectionReason;

    public TechnicianAssignmentResponse(
            Long assignmentId,
            Long technicianId,
            String technicianName,
            String username,
            String email,
            String specialization,
            String qualification,
            Integer experienceYears,
            Long propertyId,
            String propertyName,
            Long managerId,
            String managerName,
            String status,
            LocalDateTime assignedAt,
            LocalDateTime respondedAt,
            String rejectionReason) {

        this.assignmentId = assignmentId;
        this.technicianId = technicianId;
        this.technicianName = technicianName;
        this.username = username;
        this.email = email;
        this.specialization = specialization;
        this.qualification = qualification;
        this.experienceYears = experienceYears;
        this.propertyId = propertyId;
        this.propertyName = propertyName;
        this.managerId = managerId;
        this.managerName = managerName;
        this.status = status;
        this.assignedAt = assignedAt;
        this.respondedAt = respondedAt;
        this.rejectionReason = rejectionReason;
    }

    public Long getAssignmentId() {
        return assignmentId;
    }

    public Long getTechnicianId() {
        return technicianId;
    }

    public String getTechnicianName() {
        return technicianName;
    }

    public String getUsername() {
        return username;
    }

    public String getEmail() {
        return email;
    }

    public String getSpecialization() {
        return specialization;
    }

    public String getQualification() {
        return qualification;
    }

    public Integer getExperienceYears() {
        return experienceYears;
    }

    public Long getPropertyId() {
        return propertyId;
    }

    public String getPropertyName() {
        return propertyName;
    }

    public Long getManagerId() {
        return managerId;
    }

    public String getManagerName() {
        return managerName;
    }

    public String getStatus() {
        return status;
    }

    public LocalDateTime getAssignedAt() {
        return assignedAt;
    }

    public LocalDateTime getRespondedAt() {
        return respondedAt;
    }

    public String getRejectionReason() {
        return rejectionReason;
    }
}