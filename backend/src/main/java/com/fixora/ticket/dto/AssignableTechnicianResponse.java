package com.fixora.ticket.dto;

public class AssignableTechnicianResponse {

    private Long technicianId;
    private String firstName;
    private String lastName;
    private String username;
    private String phone;
    private String specialization;
    private Integer experienceYears;

    public AssignableTechnicianResponse(
            Long technicianId,
            String firstName,
            String lastName,
            String username,
            String phone,
            String specialization,
            Integer experienceYears) {

        this.technicianId = technicianId;
        this.firstName = firstName;
        this.lastName = lastName;
        this.username = username;
        this.phone = phone;
        this.specialization = specialization;
        this.experienceYears = experienceYears;
    }

    public Long getTechnicianId() {
        return technicianId;
    }

    public String getFirstName() {
        return firstName;
    }

    public String getLastName() {
        return lastName;
    }

    public String getUsername() {
        return username;
    }

    public String getPhone() {
        return phone;
    }

    public String getSpecialization() {
        return specialization;
    }

    public Integer getExperienceYears() {
        return experienceYears;
    }
}