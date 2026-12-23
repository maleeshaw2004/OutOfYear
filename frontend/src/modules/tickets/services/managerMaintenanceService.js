import api from "../../../lib/api";

// Get manager's maintenance tickets
export const getManagerMaintenanceTickets = async () => {

    const response = await api.get(
        "/manager/maintenance-tickets"
    );

    return response.data;
};

// Get technicians available for a particular ticket
export const getAvailableTechnicians = async (ticketId) => {

    const response = await api.get(
        `/manager/maintenance-tickets/${ticketId}/technicians`
    );

    return response.data;
};

// Assign technician to maintenance ticket
export const assignTechnicianToTicket = async (
    ticketId,
    technicianId
) => {

    const response = await api.patch(
        `/manager/maintenance-tickets/${ticketId}/assign`,
        {
            technicianId: Number(technicianId)
        }
    );

    return response.data;
};