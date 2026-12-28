import api from "../../../lib/api";

const path = "/manager/maintenance-tickets";
const statusNames = {
  OPEN: "Open", ASSIGNED: "Assigned", IN_PROGRESS: "In Progress",
  PENDING_REVIEW: "Pending Review", ON_HOLD: "On Hold",
  COMPLETED: "Resolved", CANCELLED: "Cancelled",
};

function displayTicket(ticket) {
  return {
    ...ticket,
    status: statusNames[ticket.ticketStatus] || ticket.ticketStatus,
    priority: ticket.priority[0] + ticket.priority.slice(1).toLowerCase(),
    block: ticket.buildingName || ticket.propertyName,
    location: [ticket.buildingName || ticket.propertyName, ticket.unitNumber].filter(Boolean).join(" · "),
    reporter: ticket.residentName,
    assignedTo: ticket.technicianName,
    due: ticket.dueDate,
    open: ["OPEN", "ASSIGNED", "IN_PROGRESS", "ON_HOLD"].includes(ticket.ticketStatus),
  };
}

export async function listTickets() {
  const { data } = await api.get(path);
  return data.map(displayTicket);
}

export async function getTicket(id, signal) {
  if (!/^[1-9][0-9]*$/.test(id)) throw new Error("Invalid ticket ID.");
  const { data } = await api.get(path + "/" + id, { signal });
  return displayTicket(data);
}

export async function listTicketActivity(id) {
  const { data } = await api.get(path + "/" + id + "/activity");
  return data;
}

export async function listTicketReviews(id) {
  const { data } = await api.get(path + "/" + id + "/reviews");
  return data;
}

export function decideTicketReview(id, reviewId, request) {
  return api.patch(path + "/" + id + "/reviews/" + reviewId, request);
}

export async function getTechnicians(id, signal) {
  const { data } = await api.get(path + "/" + id + "/technicians", { signal });
  return data;
}

export function assignTicket(id, request) {
  return api.patch(path + "/" + id + "/assign", request);
}

export async function closeTicket(id) {
  const { data } = await api.patch(path + "/" + id + "/close");
  return displayTicket(data);
}

export function archiveTicket(id) {
  return api.delete(path + "/" + id);
}

export function ticketError(error) {
  return error.response?.data?.message || "Could not complete the ticket request. Please try again.";
}
