import api from "../../../lib/api";

// ======================================
// RESIDENT APPLICATION APIs
// ======================================

export const getPendingResidentApplications = async () => {
    const response = await api.get(
        "/manager/resident-applications/pending"
    );

    return response.data;
};

export const approveResidentApplication = async (applicationId) => {
    const response = await api.put(
        `/manager/resident-applications/${applicationId}/approve`
    );

    return response.data;
};

export const rejectResidentApplication = async (applicationId) => {
    const response = await api.put(
        `/manager/resident-applications/${applicationId}/reject`
    );

    return response.data;
};


// ======================================
// MANAGER UNIT MANAGEMENT APIs
// ======================================

// Get manager units
export const getManagerUnits = async () => {
    const response = await api.get("/manager/units");

    return response.data;
};

// Add unit
export const addManagerUnit = async (unitData) => {
    const response = await api.post(
        "/manager/units",
        unitData
    );

    return response.data;
};

// Update unit
export const updateManagerUnit = async (unitId, unitData) => {
    const response = await api.put(
        `/manager/units/${unitId}`,
        unitData
    );

    return response.data;
};

// Delete unit
export const deleteManagerUnit = async (unitId) => {
    const response = await api.delete(
        `/manager/units/${unitId}`
    );

    return response.data;
};

// Hold unit
export const holdManagerUnit = async (unitId) => {
    const response = await api.patch(
        `/manager/units/${unitId}/hold`
    );

    return response.data;
};

// Release unit
export const releaseManagerUnit = async (unitId) => {
    const response = await api.patch(
        `/manager/units/${unitId}/release`
    );

    return response.data;
};

// ======================================
// TECHNICIAN ASSIGNMENT APIs
// ======================================

export const getRegisteredTechnicians = async () => {
    const response = await api.get("/manager/technicians");
    return response.data;
};

export const assignTechnician = async (technicianId, propertyId) => {
    const response = await api.post(
        "/manager/technician-assignments",
        {
            technicianId,
            propertyId
        }
    );

    return response.data;
};

export const getTechnicianAssignments = async () => {
    const response = await api.get(
        "/manager/technician-assignments"
    );

    return response.data;
};