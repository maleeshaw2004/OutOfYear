import { useState } from "react";

const storageKey = "fixora-manager-workspace-v1";
const dateFromToday = days => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};
const seed = {
  tickets: [
    { id: 1050, title: "AC Not Working", location: "Block B · R205", block: "Block B", category: "AC", priority: "High", status: "Open", assignedTo: "Kavindu Perera", reporter: "Amaya Fernando", description: "The air conditioner turns on but is not cooling properly.", due: dateFromToday(2) },
    { id: 1049, title: "Water leaking in bathroom", location: "Block A · R102", block: "Block A", category: "Plumbing", priority: "Medium", status: "In Progress", assignedTo: "", reporter: "Kasun Perera", description: "Water is leaking from the bathroom tap.", due: dateFromToday(4) },
    { id: 1048, title: "Power socket not working", location: "Block C · R305", block: "Block C", category: "Electrical", priority: "High", status: "In Progress", assignedTo: "Nimal Silva", reporter: "Nethmi Silva", description: "The wall socket has stopped working.", due: dateFromToday(6) },
    { id: 1047, title: "Door lock broken", location: "Block B · R210", block: "Block B", category: "Carpentry", priority: "Low", status: "On Hold", assignedTo: "Sahan Wijesinghe", reporter: "Amaya Fernando", description: "Door lock needs repair.", due: dateFromToday(-1) },
    { id: 1046, title: "Internet connectivity issue", location: "Block A · R410", block: "Block A", category: "Internet", priority: "Medium", status: "Resolved", assignedTo: "Tharindu Fernando", reporter: "Kasun Perera", description: "Connection is unstable.", due: dateFromToday(-3) },
    { id: 1045, title: "Ceiling fan noise", location: "Block D · R108", block: "Block D", category: "Electrical", priority: "Low", status: "Resolved", assignedTo: "Nimal Silva", reporter: "Ishara Bandara", description: "Fan makes a rattling sound.", due: dateFromToday(-5) },
  ],
  residents: [
    { id: "RES-001", name: "Amaya Fernando", email: "amaya@gmail.com", phone: "+94 77 234 5678", block: "Block B", room: "R203", status: "Active" },
    { id: "RES-002", name: "Kasun Perera", email: "kasun@gmail.com", phone: "+94 71 345 6789", block: "Block A", room: "R102", status: "Active" },
    { id: "RES-003", name: "Nethmi Silva", email: "nethmi@gmail.com", phone: "+94 76 456 7890", block: "Block B", room: "R305", status: "Active" },
    { id: "RES-004", name: "Dilshan Jayasinghe", email: "dilshan@gmail.com", phone: "+94 77 567 8901", block: "Block C", room: "R210", status: "Active" },
    { id: "RES-005", name: "Tharushi Wickrama", email: "tharushi@gmail.com", phone: "+94 70 678 9012", block: "Block A", room: "R405", status: "Pending" },
  ],
  technicians: [
    { id: "TECH-001", name: "Nimal Silva", skills: ["HVAC", "Electrical"], status: "Available", workload: 12, performance: 92 },
    { id: "TECH-002", name: "Kavindu Perera", skills: ["HVAC", "Plumbing"], status: "On Work", workload: 8, performance: 88 },
    { id: "TECH-003", name: "Sahan Wijesinghe", skills: ["Electrical", "Carpentry"], status: "Available", workload: 6, performance: 85 },
    { id: "TECH-004", name: "Tharindu Fernando", skills: ["Plumbing", "General"], status: "Available", workload: 4, performance: 78 },
    { id: "TECH-005", name: "Chandima Jayawardena", skills: ["Carpentry"], status: "On Leave", workload: 0, performance: 82 },
  ],
  blocks: [
    { id: 1, name: "Block A", floors: 4, rooms: 48 },
    { id: 2, name: "Block B", floors: 3, rooms: 36 },
    { id: 3, name: "Block C", floors: 3, rooms: 30 },
    { id: 4, name: "Block D", floors: 2, rooms: 20 },
  ],
  assets: [
    { id: "AST-001", name: "Split AC - Daikin 1.5T", type: "AC", block: "Block B", location: "R205", warranty: "Valid", serviceCount: 5 },
    { id: "AST-002", name: "Elevator - Block A", type: "Lift", block: "Block A", location: "Common", warranty: "Service due", serviceCount: 12 },
    { id: "AST-003", name: "Water Pump - Main", type: "Pump", block: "Block A", location: "Rooftop", warranty: "Valid", serviceCount: 8 },
    { id: "AST-004", name: "Smart TV - Samsung 50\"", type: "Electronics", block: "Block C", location: "Common Hall", warranty: "Valid", serviceCount: 0 },
    { id: "AST-005", name: "Water Heater - 50L", type: "Plumbing", block: "Block C", location: "R301", warranty: "Expired", serviceCount: 3 },
  ],
  events: [
    { id: 1, title: "Water cut - Block 2", description: "Water supply interruption for maintenance", type: "Water Cut", area: "Block 2", start: `${dateFromToday(0)}T14:00`, end: `${dateFromToday(0)}T17:00`, status: "Active" },
    { id: 2, title: "Power cut - All blocks", description: "Scheduled electrical supply interruption", type: "Power Cut", area: "Whole Apartment", start: `${dateFromToday(1)}T10:00`, end: `${dateFromToday(1)}T12:00`, status: "Upcoming" },
    { id: 3, title: "Lift maintenance - Block 3", description: "Routine lift inspection and servicing", type: "Maintenance", area: "Block 3", start: `${dateFromToday(3)}T09:00`, end: `${dateFromToday(3)}T13:00`, status: "Upcoming" },
  ],
  notifications: [
    { id: 1, title: "New urgent ticket assigned", body: "AC not working assigned to Kavindu Perera", type: "Tickets", read: false, ticketId: 1050 },
    { id: 2, title: "Ticket resolved", body: "Power socket repair has been completed", type: "Tickets", read: false, ticketId: 1048 },
    { id: 3, title: "Water cut scheduled", body: "Residents notified about the Block 2 water cut", type: "Announcements", read: false },
    { id: 4, title: "Maintenance summary ready", body: "Review your latest workspace activity", type: "System", read: true },
  ],
  settings: { name: "Demo Manager", email: "manager@example.com", phone: "+94 77 123 4567", emailAlerts: true, siteAlerts: true },
};

function initialState() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if (!stored) return seed;
    return { ...seed, ...stored, blocks: stored.blocks?.map(block => ({ ...block, name: /^Block [1-4]$/.test(block.name) ? `Block ${"ABCD"[Number(block.name.slice(-1)) - 1]}` : block.name })) || seed.blocks };
  }
  catch { return seed; }
}

export function useManagerStore() {
  const [data, setData] = useState(initialState);
  function update(collection, updater) {
    setData(current => {
      const next = { ...current, [collection]: updater(current[collection]) };
      localStorage.setItem(storageKey, JSON.stringify(next));
      return next;
    });
  }
  return { data, update };
}
