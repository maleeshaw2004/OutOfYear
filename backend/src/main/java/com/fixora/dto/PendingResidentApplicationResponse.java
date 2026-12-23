package com.fixora.dto;

import java.time.LocalDateTime;

public class PendingResidentApplicationResponse {

    private Long applicationId;

    private Long residentId;
    private String firstName;
    private String lastName;
    private String username;
    private String email;
    private String phone;

    private Long propertyId;
    private String propertyName;

    private Long unitId;
    private String unitNumber;
    private String unitType;

    private String buildingName;
    private String floorName;

    private String applicationStatus;
    private LocalDateTime registrationDate;

    public PendingResidentApplicationResponse() {
    }

    public PendingResidentApplicationResponse(
            Long applicationId,
            Long residentId,
            String firstName,
            String lastName,
            String username,
            String email,
            String phone,
            Long propertyId,
            String propertyName,
            Long unitId,
            String unitNumber,
            String unitType,
            String buildingName,
            String floorName,
            String applicationStatus,
            LocalDateTime registrationDate) {

        this.applicationId = applicationId;

        this.residentId = residentId;
        this.firstName = firstName;
        this.lastName = lastName;
        this.username = username;
        this.email = email;
        this.phone = phone;

        this.propertyId = propertyId;
        this.propertyName = propertyName;

        this.unitId = unitId;
        this.unitNumber = unitNumber;
        this.unitType = unitType;

        this.buildingName = buildingName;
        this.floorName = floorName;

        this.applicationStatus = applicationStatus;
        this.registrationDate = registrationDate;
    }

    public Long getApplicationId() {
        return applicationId;
    }

    public Long getResidentId() {
        return residentId;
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

    public String getUnitType() {
        return unitType;
    }

    public String getBuildingName() {
        return buildingName;
    }

    public String getFloorName() {
        return floorName;
    }

    public String getApplicationStatus() {
        return applicationStatus;
    }

    public LocalDateTime getRegistrationDate() {
        return registrationDate;
    }
}