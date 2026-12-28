package com.fixora.resident;

import com.fixora.dto.PendingResidentApplicationResponse;
import com.fixora.entity.User;
import com.fixora.property.ManagerProperty;
import com.fixora.property.ManagerPropertyRepository;
import com.fixora.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
public class ResidentApprovalService {

    private final ResidentPropertyRepository residentPropertyRepository;
    private final ManagerPropertyRepository managerPropertyRepository;
    private final UserRepository userRepository;

    public ResidentApprovalService(
            ResidentPropertyRepository residentPropertyRepository,
            ManagerPropertyRepository managerPropertyRepository,
            UserRepository userRepository) {

        this.residentPropertyRepository = residentPropertyRepository;
        this.managerPropertyRepository = managerPropertyRepository;
        this.userRepository = userRepository;
    }

    // ==========================================
    // GET PENDING RESIDENT APPLICATIONS
    // ==========================================

    @Transactional(readOnly = true)
    public List<PendingResidentApplicationResponse> getPendingApplications(
            Long managerId) {

        List<ManagerProperty> managerProperties =
                managerPropertyRepository.findByManagerId(managerId);

        List<PendingResidentApplicationResponse> responses =
                new ArrayList<>();

        for (ManagerProperty managerProperty : managerProperties) {

            Long propertyId = managerProperty.getProperty().getId();

            List<ResidentProperty> applications =
                    residentPropertyRepository
                    .findByPropertyIdAndApplicationStatus(
                            propertyId,
                            "PENDING"
                    );

            for (ResidentProperty application : applications) {

                User resident = application.getResident();

                var unit = application.getUnit();
                var floor = unit.getFloor();
                var building = floor.getBuilding();

                responses.add(
                    new PendingResidentApplicationResponse(
                        application.getId(),

                        resident.getId(),
                        resident.getFirstName(),
                        resident.getLastName(),
                        resident.getUsername(),
                        resident.getEmail(),
                        resident.getPhone(),

                        application.getProperty().getId(),
                        application.getProperty().getPropertyName(),

                        unit.getId(),
                        unit.getUnitNumber(),
                        unit.getUnitType(),

                        building.getBuildingName(),
                        floor.getFloorName(),

                        application.getApplicationStatus(),
                        application.getCreatedAt()
                    )
                );
            }
        }

        return responses;
    }

    // ==========================================
    // APPROVE RESIDENT APPLICATION
    // ==========================================

    @Transactional
    public String approveApplication(
            Long applicationId,
            Long managerId) {

        ResidentProperty application =
                residentPropertyRepository.findLockedById(applicationId)
                .orElseThrow(() ->
                        new RuntimeException("Application not found!"));

        Long propertyId = application.getProperty().getId();

        boolean isManager =
                managerPropertyRepository
                .existsByManagerIdAndPropertyId(
                        managerId,
                        propertyId
                );

        if (!isManager) {
            throw new RuntimeException(
                    "You are not authorized to manage this property!");
        }

        if (!"PENDING".equals(application.getApplicationStatus())) {
            throw new RuntimeException(
                    "This application has already been processed!");
        }

        // Serialize account status updates even for two applications from the same resident.
        User resident = userRepository.findLockedById(application.getResident().getId())
                .orElseThrow(() -> new IllegalArgumentException("Resident not found."));

        application.setApplicationStatus("APPROVED");
        residentPropertyRepository.save(application);

        resident.setAccountStatus("ACTIVE");
        resident.setIsActive(true);

        userRepository.save(resident);

        return "Resident application approved successfully!";
    }

    // ==========================================
    // REJECT RESIDENT APPLICATION
    // ==========================================

    @Transactional
    public String rejectApplication(
            Long applicationId,
            Long managerId) {

        ResidentProperty application =
                residentPropertyRepository.findLockedById(applicationId)
                .orElseThrow(() ->
                        new RuntimeException("Application not found!"));

        Long propertyId = application.getProperty().getId();

        boolean isManager =
                managerPropertyRepository
                .existsByManagerIdAndPropertyId(
                        managerId,
                        propertyId
                );

        if (!isManager) {
            throw new RuntimeException(
                    "You are not authorized to manage this property!");
        }

        if (!"PENDING".equals(application.getApplicationStatus())) {
            throw new RuntimeException(
                    "This application has already been processed!");
        }

        // Serialize account status updates even for two applications from the same resident.
        User resident = userRepository.findLockedById(application.getResident().getId())
                .orElseThrow(() -> new IllegalArgumentException("Resident not found."));

        application.setApplicationStatus("REJECTED");
        residentPropertyRepository.save(application);

        boolean hasApprovedApplication =
                residentPropertyRepository
                .findByResidentId(resident.getId())
                .stream()
                .anyMatch(r ->
                        "APPROVED".equals(r.getApplicationStatus()));

        boolean hasPendingApplication =
                residentPropertyRepository
                .findByResidentId(resident.getId())
                .stream()
                .anyMatch(r ->
                        "PENDING".equals(r.getApplicationStatus()));

        if (hasApprovedApplication) {

            resident.setAccountStatus("ACTIVE");
            resident.setIsActive(true);

        } else if (hasPendingApplication) {

            resident.setAccountStatus("PENDING");
            resident.setIsActive(false);

        } else {

            resident.setAccountStatus("REJECTED");
            resident.setIsActive(false);
        }

        userRepository.save(resident);

        return "Resident application rejected successfully!";
    }
}