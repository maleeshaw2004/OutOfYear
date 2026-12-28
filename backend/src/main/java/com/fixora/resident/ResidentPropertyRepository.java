
package com.fixora.resident;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ResidentPropertyRepository
        extends JpaRepository<ResidentProperty, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<ResidentProperty> findLockedById(Long id);

    // Find all properties belonging to a resident
    List<ResidentProperty> findByResidentId(Long residentId);

    // Find residents belonging to a property
    List<ResidentProperty> findByPropertyId(Long propertyId);

    // Find pending applications for a property
    List<ResidentProperty> findByPropertyIdAndApplicationStatus(
            Long propertyId,
            String applicationStatus
    );

    // Check duplicate resident-property-unit relationship
    boolean existsByResidentIdAndPropertyIdAndUnitId(
            Long residentId,
            Long propertyId,
            Long unitId
    );

    // Check whether a unit is already reserved or occupied
    boolean existsByUnitIdAndApplicationStatusIn(
            Long unitId,
            List<String> statuses
    );

    // Check whether any application history exists for a unit
    boolean existsByUnitId(Long unitId);

    // Find an approved property and unit belonging to a resident
    Optional<ResidentProperty>
    findByResidentIdAndPropertyIdAndUnitIdAndApplicationStatus(
            Long residentId,
            Long propertyId,
            Long unitId,
            String applicationStatus
    );
}
