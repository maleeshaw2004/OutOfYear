package com.fixora.ticket.repository;

import com.fixora.ticket.entity.MaintenanceTicket;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MaintenanceTicketRepository
        extends JpaRepository<MaintenanceTicket, Long> {

    // Resident: Get own tickets
    List<MaintenanceTicket>
    findByResidentIdOrderByCreatedAtDesc(Long residentId);

    // Manager: Get own tickets
    List<MaintenanceTicket>
    findByManagerIdOrderByCreatedAtDesc(Long managerId);

    // Technician: Get assigned tickets
    List<MaintenanceTicket>
    findByTechnicianIdOrderByCreatedAtDesc(Long technicianId);
}