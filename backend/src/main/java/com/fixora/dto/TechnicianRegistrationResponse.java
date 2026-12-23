package com.fixora.dto;

public class TechnicianRegistrationResponse {

    private final Long userId;
    private final Long profileId;

    private final String firstName;
    private final String lastName;
    private final String username;
    private final String email;

    private final String role;
    private final String specialization;
    private final String message;

    public TechnicianRegistrationResponse(
            Long userId,
            Long profileId,
            String firstName,
            String lastName,
            String username,
            String email,
            String role,
            String specialization,
            String message) {

        this.userId = userId;
        this.profileId = profileId;
        this.firstName = firstName;
        this.lastName = lastName;
        this.username = username;
        this.email = email;
        this.role = role;
        this.specialization = specialization;
        this.message = message;
    }

    public Long getUserId() {
        return userId;
    }

    public Long getProfileId() {
        return profileId;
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

    public String getRole() {
        return role;
    }

    public String getSpecialization() {
        return specialization;
    }

    public String getMessage() {
        return message;
    }
}