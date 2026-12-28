export const monitoring = {
  tickets: { title: "Maintenance Tickets", subtitle: "Track maintenance across apartments",
    fields: { category: "Category", priority: "Priority", assignee: "Technician", due: "Due date" },
    details: { room: "Location", resident: "Reported by" } },
  reviews: { title: "Job Reviews", subtitle: "Technician submissions and manager decisions",
    fields: { technician: "Technician", submitted: "Submitted", ticketId: "Ticket ID" } },
  residents: { title: "Residents", subtitle: "Track applications and room assignments",
    fields: { room: "Room", joined: "Move-in date" } },
  technicians: { title: "Technicians", subtitle: "Track technician assignments across apartments",
    fields: { specialty: "Specialty" } },
  managers: { title: "Property Managers", subtitle: "Track managers assigned to properties",
    fields: { email: "Email", blocks: "Blocks" } },
  assets: { title: "Assets and Servicing", subtitle: "Track equipment and its service history",
    fields: { room: "Location", service: "Next service" } },
  notices: { title: "Property Notices", subtitle: "Track scheduled maintenance and announcements",
    fields: { audience: "Audience", date: "Scheduled date" } },
  billing: { title: "Subscriptions and Billing", subtitle: "Configured plans, fees, and trial end dates",
    fields: { plan: "Plan", fee: "Monthly fee (LKR)", date: "Trial ends" } },
};

export const statusTones = {
  Pending: "amber", Trial: "amber", "Needs Service": "amber", Suspended: "red",
  "On Hold": "amber", Assigned: "blue", Scheduled: "blue", Open: "blue",
};
