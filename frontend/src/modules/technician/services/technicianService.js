
import api from "../../../lib/api";

// Register a new technician
export const registerTechnician = async (formData) => {

    const response = await api.post(
        "/auth/register/technician",
        formData,
        {
            headers: {
                "Content-Type": "multipart/form-data"
            }
        }
    );

    return response.data;
};


// Get assignment requests for the logged-in technician
export const getMyAssignments = async () => {

    const response = await api.get(
        "/technician/assignments"
    );

    return response.data;
};


// Accept / Reject property assignment with rejection reason
export const respondToAssignment = async (
    assignmentId,
    status,
    rejectionReason = ""
) => {

    const response = await api.patch(
        `/technician/assignments/${assignmentId}/respond`,
        {
            status,
            rejectionReason
        }
    );

    return response.data;
};


// Get assigned maintenance tickets
export const getMyMaintenanceTickets = async () => {

    const response = await api.get(
        "/technician/maintenance-tickets"
    );

    return response.data;
};


// Update maintenance ticket status
export const updateMaintenanceTicketStatus = async (
    ticketId,
    status
) => {

    const response = await api.patch(
        `/technician/maintenance-tickets/${ticketId}/status`,
        {
            status
        }
    );

    return response.data;
};


// Reject maintenance ticket with reason
export const rejectMaintenanceTicket = async (
    ticketId,
    rejectionReason
) => {

    const response = await api.patch(
        `/technician/maintenance-tickets/${ticketId}/reject`,
        {
            rejectionReason
        }
    );

    return response.data;
};

// Get maintenance ticket activity history
export const getTechnicianTicketHistory = async (ticketId) => {

    const response = await api.get(
        `/technician/maintenance-tickets/${ticketId}/history`
    );

    return response.data;
};
