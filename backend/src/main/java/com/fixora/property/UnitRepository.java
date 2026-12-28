package com.fixora.property;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UnitRepository extends JpaRepository<Unit, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Unit> findLockedById(Long id);

    // Find units belonging to a floor
    List<Unit> findByFloorId(Long floorId);

    // Find all units belonging to a property
    List<Unit> findByFloor_Building_Property_Id(Long propertyId);

    // Find only units with a specific availability status
    List<Unit> findByFloor_Building_Property_IdAndAvailabilityStatus(
            Long propertyId,
            String availabilityStatus
    );

    // Check duplicate unit number in a floor
    boolean existsByFloorIdAndUnitNumber(
            Long floorId,
            String unitNumber
    );

    // Check duplicate unit number excluding current unit
    boolean existsByFloorIdAndUnitNumberAndIdNot(
            Long floorId,
            String unitNumber,
            Long unitId
    );
}
