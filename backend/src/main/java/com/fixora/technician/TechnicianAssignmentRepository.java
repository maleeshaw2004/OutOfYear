package com.fixora.technician;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TechnicianAssignmentRepository
        extends JpaRepository<TechnicianPropertyAssignment, Long> {

    List<TechnicianPropertyAssignment> findByTechnicianId(Long technicianId);

    List<TechnicianPropertyAssignment> findByManagerId(Long managerId);

    List<TechnicianPropertyAssignment> findByTechnicianIdAndAssignmentStatus(
            Long technicianId,
            String assignmentStatus
    );

    boolean existsByTechnicianIdAndPropertyId(
            Long technicianId,
            Long propertyId
    );

    Optional<TechnicianPropertyAssignment> findByIdAndTechnicianId(
            Long id,
            Long technicianId
    );

    List<TechnicianPropertyAssignment> findByTechnicianIdOrderByAssignedAtDesc(
            Long technicianId
    );

    List<TechnicianPropertyAssignment> findByManagerIdOrderByAssignedAtDesc(
            Long managerId
    );

    // Find accepted technicians assigned to a property by a manager
    List<TechnicianPropertyAssignment>
    findByManagerIdAndPropertyIdAndAssignmentStatus(
            Long managerId,
            Long propertyId,
            String assignmentStatus
    );
}