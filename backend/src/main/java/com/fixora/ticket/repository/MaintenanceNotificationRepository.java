
package com.fixora.ticket.repository;

import com.fixora.ticket.entity.MaintenanceNotification;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MaintenanceNotificationRepository
        extends JpaRepository<MaintenanceNotification, Long> {

    List<MaintenanceNotification>
    findByUserIdOrderByCreatedAtDesc(Long userId);

    List<MaintenanceNotification>
    findByUserIdAndIsReadFalseOrderByCreatedAtDesc(Long userId);

    long countByUserIdAndIsReadFalse(Long userId);
}
