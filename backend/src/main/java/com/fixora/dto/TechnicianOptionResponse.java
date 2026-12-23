package com.fixora.dto;

public class TechnicianOptionResponse {

    private Long technicianId;

    private String firstName;

    private String lastName;

    private String username;

    private String email;

    private String phone;

    private String specialization;

    private String qualification;

    private Integer experienceYears;

    public TechnicianOptionResponse(
            Long technicianId,
            String firstName,
            String lastName,
            String username,
            String email,
            String phone,
            String specialization,
            String qualification,
            Integer experienceYears) {

        this.technicianId = technicianId;
        this.firstName = firstName;
        this.lastName = lastName;
        this.username = username;
        this.email = email;
        this.phone = phone;
        this.specialization = specialization;
        this.qualification = qualification;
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

    public String getEmail() {
        return email;
    }

    public String getPhone() {
        return phone;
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
}