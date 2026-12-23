package com.fixora.technician;

import com.fixora.dto.TechnicianAssignmentResponse;
import com.fixora.dto.TechnicianOptionResponse;

import com.fixora.entity.User;
import com.fixora.entity.Role;

import com.fixora.property.Property;
import com.fixora.property.PropertyRepository;
import com.fixora.property.ManagerPropertyRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class TechnicianAssignmentService {

    private final TechnicianAssignmentRepository assignmentRepository;

    private final TechnicianProfileRepository profileRepository;

    private final PropertyRepository propertyRepository;

    private final ManagerPropertyRepository managerPropertyRepository;

    public TechnicianAssignmentService(
            TechnicianAssignmentRepository assignmentRepository,
            TechnicianProfileRepository profileRepository,
            PropertyRepository propertyRepository,
            ManagerPropertyRepository managerPropertyRepository) {

        this.assignmentRepository = assignmentRepository;
        this.profileRepository = profileRepository;
        this.propertyRepository = propertyRepository;
        this.managerPropertyRepository = managerPropertyRepository;
    }

    // Check user role
    private void requireRole(User user, String expectedRole) {

        boolean valid = user.getRoles()
                .stream()
                .map(Role::getRoleName)
                .anyMatch(expectedRole::equals);

        if (!valid) {
            throw new IllegalArgumentException(
                    "You are not authorized to perform this action."
            );
        }
    }

    // Get all registered technicians
    @Transactional(readOnly = true)
    public List<TechnicianOptionResponse> getTechnicians(User manager) {

        requireRole(manager, "PROPERTY_MANAGER");

        return profileRepository.findAll()
                .stream()
                .filter(profile -> profile.getUser().isActive())
                .map(profile -> {

                    User technician = profile.getUser();

                    boolean technicianRole = technician.getRoles()
                            .stream()
                            .anyMatch(role ->
                                    "TECHNICIAN".equals(role.getRoleName()));

                    if (!technicianRole) {
                        return null;
                    }

                    return new TechnicianOptionResponse(
                            technician.getId(),
                            technician.getFirstName(),
                            technician.getLastName(),
                            technician.getUsername(),
                            technician.getEmail(),
                            technician.getPhone(),
                            profile.getSpecialization(),
                            profile.getQualification(),
                            profile.getExperienceYears()
                    );

                })
                .filter(response -> response != null)
                .toList();
    }

    // Assign technician to manager's property
    @Transactional
    public TechnicianAssignmentResponse assignTechnician(
            User manager,
            Long technicianId,
            Long propertyId) {

        requireRole(manager, "PROPERTY_MANAGER");

        // Verify manager owns this property
        boolean ownsProperty =
                managerPropertyRepository
                        .existsByManagerIdAndPropertyId(
                                manager.getId(),
                                propertyId
                        );

        if (!ownsProperty) {
            throw new IllegalArgumentException(
                    "You cannot assign technicians to this property."
            );
        }

        // Find technician profile
        TechnicianProfile profile = profileRepository
                .findByUserId(technicianId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Technician not found."
                        ));

        User technician = profile.getUser();

        if (!technician.isActive()) {
            throw new IllegalArgumentException(
                    "This technician account is inactive."
            );
        }

        requireRole(technician, "TECHNICIAN");

        // Check duplicate assignment
        if (assignmentRepository
                .existsByTechnicianIdAndPropertyId(
                        technicianId,
                        propertyId)) {

            throw new IllegalArgumentException(
                    "This technician has already been assigned to this property."
            );
        }

        Property property = propertyRepository.findById(propertyId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Property not found."
                        ));

        TechnicianPropertyAssignment assignment =
                new TechnicianPropertyAssignment();

        assignment.setTechnician(technician);
        assignment.setManager(manager);
        assignment.setProperty(property);
        assignment.setAssignmentStatus("PENDING");

        TechnicianPropertyAssignment saved =
                assignmentRepository.save(assignment);

        return toResponse(saved, profile);
    }

    // Get technician's assignment requests
    @Transactional(readOnly = true)
    public List<TechnicianAssignmentResponse> getTechnicianAssignments(
            User technician) {

        requireRole(technician, "TECHNICIAN");

        return assignmentRepository
                .findByTechnicianIdOrderByAssignedAtDesc(
                        technician.getId())
                .stream()
                .map(assignment -> {

                    TechnicianProfile profile =
                            profileRepository.findByUserId(
                                    assignment.getTechnician().getId()
                            ).orElseThrow();

                    return toResponse(assignment, profile);
                })
                .toList();
    }

    // Accept or reject assignment with rejection reason
    @Transactional
    public TechnicianAssignmentResponse respondToAssignment(
            User technician,
            Long assignmentId,
            String response,
            String rejectionReason) {

        requireRole(technician, "TECHNICIAN");

        // Validate response status
        if (!"ACCEPTED".equals(response)
                && !"REJECTED".equals(response)) {

            throw new IllegalArgumentException(
                    "Invalid assignment response."
            );
        }

        // Find assignment
        TechnicianPropertyAssignment assignment =
                assignmentRepository.findById(assignmentId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Assignment not found."
                                ));

        // Verify assignment ownership
        if (!assignment.getTechnician().getId()
                .equals(technician.getId())) {

            throw new IllegalArgumentException(
                    "You cannot respond to this assignment."
            );
        }

        // Only pending assignments can be responded to
        if (!"PENDING".equals(
                assignment.getAssignmentStatus())) {

            throw new IllegalArgumentException(
                    "This assignment has already been responded to."
            );
        }

        // Validate rejection reason
        if ("REJECTED".equals(response)) {

            if (rejectionReason == null
                    || rejectionReason.trim().isEmpty()) {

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

            assignment.setRejectionReason(rejectionReason);

        } else {

            assignment.setRejectionReason(null);
        }

        // Update assignment
        assignment.setAssignmentStatus(response);
        assignment.setRespondedAt(LocalDateTime.now());

        TechnicianPropertyAssignment saved =
                assignmentRepository.save(assignment);

        TechnicianProfile profile =
                profileRepository.findByUserId(technician.getId())
                        .orElseThrow();

        return toResponse(saved, profile);
    }

    // Manager views own assignment requests
    @Transactional(readOnly = true)
    public List<TechnicianAssignmentResponse> getManagerAssignments(
            User manager) {

        requireRole(manager, "PROPERTY_MANAGER");

        return assignmentRepository
                .findByManagerIdOrderByAssignedAtDesc(
                        manager.getId())
                .stream()
                .map(assignment -> {

                    TechnicianProfile profile =
                            profileRepository.findByUserId(
                                    assignment.getTechnician().getId()
                            ).orElseThrow();

                    return toResponse(assignment, profile);
                })
                .toList();
    }

    // Convert entity to response
    private TechnicianAssignmentResponse toResponse(
            TechnicianPropertyAssignment assignment,
            TechnicianProfile profile) {

        User technician = assignment.getTechnician();
        Property property = assignment.getProperty();
        User manager = assignment.getManager();

        return new TechnicianAssignmentResponse(
                assignment.getId(),
                technician.getId(),
                technician.getFirstName() + " " +
                        technician.getLastName(),
                technician.getUsername(),
                technician.getEmail(),
                profile.getSpecialization(),
                profile.getQualification(),
                profile.getExperienceYears(),
                property.getId(),
                property.getPropertyName(),
                manager.getId(),
                manager.getFirstName() + " " +
                        manager.getLastName(),
                assignment.getAssignmentStatus(),
                assignment.getAssignedAt(),
                assignment.getRespondedAt(),
                assignment.getRejectionReason()
        );
    }
}