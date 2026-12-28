import api from "../../../lib/api";

// Create maintenance ticket
export const createMaintenanceTicket = async (formData) => {
    const response = await api.post(
        "/resident/maintenance-tickets",
        formData,
        {
            headers: {
                "Content-Type": "multipart/form-data"
            }
        }
    );

    return response.data;
};

// Get resident's maintenance tickets
export const getMyMaintenanceTickets = async () => {
    const response = await api.get(
        "/resident/maintenance-tickets"
    );

    return response.data;
};
