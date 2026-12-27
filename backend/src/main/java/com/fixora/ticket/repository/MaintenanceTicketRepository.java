package com.fixora.ticket.repository;

import com.fixora.ticket.entity.MaintenanceTicket;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MaintenanceTicketRepository
        extends JpaRepository<MaintenanceTicket, Long> {

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    java.util.Optional<MaintenanceTicket> findByIdAndArchivedAtIsNull(Long id);

    boolean existsByUnitId(Long unitId);

    // Resident: Get own tickets
    List<MaintenanceTicket>
    findByResidentIdOrderByCreatedAtDesc(Long residentId);

    // Manager: Get own tickets
    List<MaintenanceTicket>
    findByManagerIdAndArchivedAtIsNullOrderByCreatedAtDesc(Long managerId);

    // Technician: Get assigned tickets
    List<MaintenanceTicket>
    findByTechnicianIdOrderByCreatedAtDesc(Long technicianId);
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    java.util.Optional<MaintenanceTicket> findByIdAndManagerIdAndArchivedAtIsNull(Long id, Long managerId);
}
