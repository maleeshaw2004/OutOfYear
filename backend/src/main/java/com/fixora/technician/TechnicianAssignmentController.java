
package com.fixora.technician;

import com.fixora.dto.TechnicianAssignmentResponse;
import com.fixora.dto.TechnicianOptionResponse;
import com.fixora.entity.User;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;

import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class TechnicianAssignmentController {

    private final TechnicianAssignmentService assignmentService;

    public TechnicianAssignmentController(
            TechnicianAssignmentService assignmentService) {

        this.assignmentService = assignmentService;
    }

    // Manager: View registered technicians
    @GetMapping("/manager/technicians")
    public List<TechnicianOptionResponse> getTechnicians(
            Authentication authentication) {

        User manager = (User) authentication.getPrincipal();

        return assignmentService.getTechnicians(manager);
    }

    // Manager: Assign technician
    @PostMapping("/manager/technician-assignments")
    @ResponseStatus(HttpStatus.CREATED)
    public TechnicianAssignmentResponse assignTechnician(
            Authentication authentication,
            @RequestBody Map<String, Long> request) {

        User manager = (User) authentication.getPrincipal();

        Long technicianId = request.get("technicianId");
        Long propertyId = request.get("propertyId");

        if (technicianId == null || propertyId == null) {
            throw new IllegalArgumentException(
                    "Technician and property are required."
            );
        }

        return assignmentService.assignTechnician(
                manager,
                technicianId,
                propertyId
        );
    }

    // Manager: View assignment statuses
    @GetMapping("/manager/technician-assignments")
    public List<TechnicianAssignmentResponse> getManagerAssignments(
            Authentication authentication) {

        User manager = (User) authentication.getPrincipal();

        return assignmentService.getManagerAssignments(manager);
    }

    // Technician: View assignment requests
    @GetMapping("/technician/assignments")
    public List<TechnicianAssignmentResponse> getTechnicianAssignments(
            Authentication authentication) {

        User technician = (User) authentication.getPrincipal();

        return assignmentService.getTechnicianAssignments(technician);
    }

    // Technician: Accept / Reject assignment with rejection reason
    @PatchMapping("/technician/assignments/{assignmentId}/respond")
    public TechnicianAssignmentResponse respondToAssignment(
            Authentication authentication,
            @PathVariable Long assignmentId,
            @RequestBody Map<String, String> request) {

        User technician = (User) authentication.getPrincipal();

        String status = request.get("status");

        String rejectionReason = request.get("rejectionReason");

        return assignmentService.respondToAssignment(
                technician,
                assignmentId,
                status,
                rejectionReason
        );
    }
}
