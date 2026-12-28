package com.fixora.property;

import com.fixora.dto.ManagerUnitRequest;
import com.fixora.dto.ManagerUnitResponse;
import com.fixora.entity.User;
import com.fixora.resident.ResidentPropertyRepository;
import com.fixora.ticket.repository.MaintenanceTicketRepository;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class ManagerUnitService {

    private final UnitRepository unitRepository;

    private final FloorRepository floorRepository;

    private final ManagerPropertyRepository managerPropertyRepository;

    private final ResidentPropertyRepository residentPropertyRepository;
    private final MaintenanceTicketRepository ticketRepository;


    public ManagerUnitService(
            UnitRepository unitRepository,
            FloorRepository floorRepository,
            ManagerPropertyRepository managerPropertyRepository,
            ResidentPropertyRepository residentPropertyRepository,
            MaintenanceTicketRepository ticketRepository) {

        this.unitRepository = unitRepository;
        this.floorRepository = floorRepository;
        this.managerPropertyRepository = managerPropertyRepository;
        this.residentPropertyRepository = residentPropertyRepository;
        this.ticketRepository = ticketRepository;
    }


    // ==========================================
    // VALIDATE MANAGER
    // ==========================================

    private void validateManager(User manager) {

        boolean isManager = manager.getRoles()
                .stream()
                .anyMatch(role ->
                        "PROPERTY_MANAGER".equals(role.getRoleName()));

        if (!isManager) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only property managers can manage units"
            );
        }
    }


    // ==========================================
    // VALIDATE PROPERTY OWNERSHIP
    // ==========================================

    private void validatePropertyOwnership(
            User manager,
            Long propertyId) {

        boolean managerOwnsProperty =
                managerPropertyRepository
                        .existsByManagerIdAndPropertyId(
                                manager.getId(),
                                propertyId
                        );

        if (!managerOwnsProperty) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not authorized to manage this property"
            );
        }
    }


    // ==========================================
    // FIND UNIT
    // ==========================================

    private Unit findUnit(Long unitId) {

        return unitRepository.findLockedById(unitId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Unit not found"
                        ));
    }


    // ==========================================
    // CHECK ACTIVE APPLICATIONS
    // ==========================================

    private boolean hasActiveApplication(Long unitId) {

        return residentPropertyRepository
                .existsByUnitIdAndApplicationStatusIn(
                        unitId,
                        List.of("PENDING", "APPROVED")
                );
    }


    // ==========================================
    // GET MANAGER UNITS
    // ==========================================

    @Transactional(readOnly = true)
    public List<ManagerUnitResponse> getManagerUnits(User manager) {

        validateManager(manager);

        return managerPropertyRepository
                .findByManagerId(manager.getId())
                .stream()
                .flatMap(managerProperty ->

                        unitRepository
                                .findByFloor_Building_Property_Id(
                                        managerProperty.getProperty().getId())
                                .stream()

                )
                .map(this::mapToResponse)
                .toList();
    }


    // ==========================================
    // ADD UNIT
    // ==========================================

    @Transactional
    public ManagerUnitResponse addUnit(
            User manager,
            ManagerUnitRequest request) {

        validateManager(manager);

        if (request.floorId() == null ||
                request.unitNumber() == null ||
                request.unitNumber().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Floor ID and Unit Number are required"
            );
        }

        Floor floor = floorRepository.findById(request.floorId())
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Floor not found"
                        ));

        Long propertyId = floor.getBuilding()
                .getProperty()
                .getId();

        validatePropertyOwnership(manager, propertyId);

        String unitNumber = roomField(request.unitNumber(), "Room number");

        if (unitRepository.existsByFloorIdAndUnitNumber(
                floor.getId(),
                unitNumber)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This unit number already exists on this floor"
            );
        }

        Unit unit = new Unit(
                floor,
                unitNumber,
                roomField(request.unitType(), "Room type")
        );

        Unit savedUnit = saveUnit(unit);

        return mapToResponse(savedUnit);
    }


    // ==========================================
    // EDIT UNIT
    // ==========================================

    @Transactional
    public ManagerUnitResponse updateUnit(
            User manager,
            Long unitId,
            ManagerUnitRequest request) {

        validateManager(manager);

        Unit unit = findUnit(unitId);

        Long currentPropertyId = unit.getFloor()
                .getBuilding()
                .getProperty()
                .getId();

        validatePropertyOwnership(manager, currentPropertyId);

        if (request.unitNumber() == null ||
                request.unitNumber().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unit Number is required"
            );
        }

        Floor newFloor = unit.getFloor();

        // Floor can be changed if a new floorId is supplied
        if (request.floorId() != null) {

            newFloor = floorRepository.findById(request.floorId())
                    .orElseThrow(() ->
                            new ResponseStatusException(
                                    HttpStatus.NOT_FOUND,
                                    "Floor not found"
                            ));

            Long newPropertyId = newFloor.getBuilding()
                    .getProperty()
                    .getId();

            validatePropertyOwnership(manager, newPropertyId);
            // Applications and tickets keep the original property ID.
            if (!currentPropertyId.equals(newPropertyId)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "A room can only move between floors in the same property.");
            }
        }

        String newUnitNumber = roomField(request.unitNumber(), "Room number");

        if (unitRepository.existsByFloorIdAndUnitNumberAndIdNot(
                newFloor.getId(),
                newUnitNumber,
                unitId)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This unit number already exists on this floor"
            );
        }

        unit.setFloor(newFloor);

        unit.setUnitNumber(newUnitNumber);

        unit.setUnitType(roomField(request.unitType(), "Room type"));

        Unit updatedUnit = saveUnit(unit);

        return mapToResponse(updatedUnit);
    }


    // ==========================================
    // DELETE UNIT
    // ==========================================

    @Transactional
    public String deleteUnit(
            User manager,
            Long unitId) {

        validateManager(manager);

        Unit unit = findUnit(unitId);

        Long propertyId = unit.getFloor()
                .getBuilding()
                .getProperty()
                .getId();

        validatePropertyOwnership(manager, propertyId);

        if (hasActiveApplication(unitId)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete this unit because it has a pending or approved resident application"
            );
        }

        // Preserve rejected application history.
        // Do not delete a unit that is referenced by any application.
        if (residentPropertyRepository.existsByUnitId(unitId)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete this unit because application history exists"
            );
        }

        if (ticketRepository.existsByUnitId(unitId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Cannot delete this room because it has maintenance ticket history.");
        }

        unitRepository.delete(unit);

        return "Unit deleted successfully";
    }


    // ==========================================
    // HOLD UNIT
    // ==========================================

    @Transactional
    public String holdUnit(
            User manager,
            Long unitId) {

        validateManager(manager);

        Unit unit = findUnit(unitId);

        Long propertyId = unit.getFloor()
                .getBuilding()
                .getProperty()
                .getId();

        validatePropertyOwnership(manager, propertyId);

        if (hasActiveApplication(unitId)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot hold this unit because it has a pending or approved resident application"
            );
        }

        if ("ON_HOLD".equals(unit.getAvailabilityStatus())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This unit is already on hold"
            );
        }

        unit.setAvailabilityStatus("ON_HOLD");

        unitRepository.save(unit);

        return "Unit placed on hold successfully";
    }


    // ==========================================
    // RELEASE UNIT
    // ==========================================

    @Transactional
    public String releaseUnit(
            User manager,
            Long unitId) {

        validateManager(manager);

        Unit unit = findUnit(unitId);

        Long propertyId = unit.getFloor()
                .getBuilding()
                .getProperty()
                .getId();

        validatePropertyOwnership(manager, propertyId);

        if (!"ON_HOLD".equals(unit.getAvailabilityStatus())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This unit is not currently on hold"
            );
        }

        unit.setAvailabilityStatus("AVAILABLE");

        unitRepository.save(unit);

        return "Unit released successfully";
    }


    // ==========================================
    // MAP UNIT RESPONSE
    // ==========================================

    private ManagerUnitResponse mapToResponse(Unit unit) {

        Floor floor = unit.getFloor();

        Building building = floor.getBuilding();

        Property property = building.getProperty();

        return new ManagerUnitResponse(
                unit.getId(),
                property.getId(),
                property.getPropertyName(),
                building.getId(),
                building.getBuildingName(),
                floor.getId(),
                floor.getFloorName(),
                unit.getUnitNumber(),
                unit.getUnitType(),
                unit.getAvailabilityStatus()
        );
    }

    private String roomField(String value, String label) {
        String text = value == null ? null : value.trim();
        if (text != null && text.length() > 50) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, label + " must be 50 characters or less.");
        }
        return text;
    }

    private Unit saveUnit(Unit unit) {
        try {
            return unitRepository.saveAndFlush(unit);
        } catch (DataIntegrityViolationException error) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This room number is already used on this floor.");
        }
    }

}
