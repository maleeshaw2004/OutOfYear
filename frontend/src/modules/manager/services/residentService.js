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
