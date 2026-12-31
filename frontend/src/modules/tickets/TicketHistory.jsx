
import { useMemo, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import ManagerSidebar from "../../components/layout/ManagerSidebar";

import "../../pages/Dashboard.css";
import "./TicketHistory.css";

// Sample data for UI testing only
const sampleTickets = [
    {
        id: 1024,
        title: "Water leakage in bathroom",
        unit: "A-204",
        property: "Block A",
        resident: "Kamal Perera",
        technician: "Nimal Silva",
        status: "COMPLETED",
        updated: "Dec 28, 2026 - 02:00 PM",
        priority: "HIGH"
    },
    {
        id: 1023,
        title: "Light not working",
        unit: "B-101",
        property: "Block B",
        resident: "Saman Fernando",
        technician: "Kasun Perera",
        status: "IN_PROGRESS",
        updated: "Dec 28, 2026 - 11:30 AM",
        priority: "MEDIUM"
    },
    {
        id: 1022,
        title: "AC service request",
        unit: "A-302",
        property: "Block A",
        resident: "Nuwan Silva",
        technician: "Not assigned",
        status: "ASSIGNED",
        updated: "Dec 27, 2026 - 04:15 PM",
        priority: "LOW"
    },
    {
        id: 1021,
        title: "Door lock repair",
        unit: "C-103",
        property: "Block C",
        resident: "Amal Perera",
        technician: "Not assigned",
        status: "OPEN",
        updated: "Dec 27, 2026 - 09:20 AM",
        priority: "HIGH"
    }
];

const sampleEvents = [
    {
        title: "Ticket Created",
        description: "Maintenance request was submitted by the Resident.",
        actor: "Resident",
        date: "Dec 27, 2026 - 09:00 AM",
        type: "created"
    },
    {
        title: "Technician Assigned",
        description: "Technician was assigned to this ticket.",
        actor: "Manager",
        date: "Dec 27, 2026 - 10:30 AM",
        type: "assigned"
    },
    {
        title: "Status Changed",
        description: "Status changed from ASSIGNED to IN_PROGRESS.",
        actor: "Technician",
        date: "Dec 27, 2026 - 11:00 AM",
        type: "progress"
    },
    {
        title: "Ticket Completed",
        description: "Maintenance work was completed.",
        actor: "Technician",
        date: "Dec 28, 2026 - 02:00 PM",
        type: "completed"
    }
];

function TicketHistory() {
    const { user } = useAuth();

    const [tickets] = useState(sampleTickets);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [selectedTicket, setSelectedTicket] = useState(null);

    const filteredTickets = useMemo(() => {
        return tickets.filter((ticket) => {
            const searchValue = search.toLowerCase();

            const matchesSearch =
                String(ticket.id).includes(searchValue) ||
                ticket.title.toLowerCase().includes(searchValue) ||
                ticket.unit.toLowerCase().includes(searchValue);

            const matchesStatus =
                statusFilter === "ALL" ||
                ticket.status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [tickets, search, statusFilter]);

    const getStatusClass = (status) => {
        return status.toLowerCase().replace("_", "-");
    };

    return (
        <div className="manager-dashboard">

            <ManagerSidebar activePage="history" />

            <main className="manager-main">

                <header className="manager-topbar">
                    <div>
                        <p className="manager-breadcrumb">
                            Workspace / Ticket History
                        </p>
                        <h1>Ticket History</h1>
                    </div>

                    <div className="manager-topbar-user">
                        <span className="manager-online-dot"></span>
                        {user?.firstName} {user?.lastName}
                    </div>
                </header>

                <section className="manager-page-content">

                    <div className="history-welcome">
                        <div>
                            <p className="manager-eyebrow">
                                MAINTENANCE RECORDS
                            </p>

                            <h2>Ticket History Overview</h2>

                            <p>
                                View and track the history of maintenance tickets.
                            </p>
                        </div>
                    </div>

                    {/* Statistics */}

                    <div className="history-stats">

                        <div className="history-stat-card">
                            <span>Total Tickets</span>
                            <strong>{tickets.length}</strong>
                        </div>

                        <div className="history-stat-card">
                            <span>Open</span>
                            <strong>
                                {tickets.filter(t => t.status === "OPEN").length}
                            </strong>
                        </div>

                        <div className="history-stat-card">
                            <span>In Progress</span>
                            <strong>
                                {tickets.filter(t => t.status === "IN_PROGRESS").length}
                            </strong>
                        </div>

                        <div className="history-stat-card">
                            <span>Completed</span>
                            <strong>
                                {tickets.filter(t => t.status === "COMPLETED").length}
                            </strong>
                        </div>

                    </div>

                    {/* Ticket History Table */}

                    <section className="history-panel">

                        <div className="history-panel-heading">
                            <div>
                                <h2>Maintenance Ticket Records</h2>
                                <p>
                                    Search and view maintenance ticket history.
                                </p>
                            </div>
                        </div>

                        {/* Search and Filter */}

                        <div className="history-filters">

                            <input
                                type="text"
                                placeholder="Search Ticket ID, title or unit..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />

                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                            >
                                <option value="ALL">All Status</option>
                                <option value="OPEN">Open</option>
                                <option value="ASSIGNED">Assigned</option>
                                <option value="IN_PROGRESS">In Progress</option>
                                <option value="COMPLETED">Completed</option>
                            </select>

                        </div>

                        {/* Table */}

                        <div className="history-table-wrapper">

                            <table className="history-table">

                                <thead>
                                    <tr>
                                        <th>Ticket ID</th>
                                        <th>Issue</th>
                                        <th>Property / Unit</th>
                                        <th>Resident</th>
                                        <th>Status</th>
                                        <th>Last Updated</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>

                                <tbody>

                                    {filteredTickets.map((ticket) => (

                                        <tr key={ticket.id}>

                                            <td>
                                                <strong>#{ticket.id}</strong>
                                            </td>

                                            <td>{ticket.title}</td>

                                            <td>
                                                <strong>{ticket.property}</strong>
                                                <small className="history-subtext">
                                                    Unit {ticket.unit}
                                                </small>
                                            </td>

                                            <td>{ticket.resident}</td>

                                            <td>
                                                <span className={`history-status ${getStatusClass(ticket.status)}`}>
                                                    {ticket.status.replace("_", " ")}
                                                </span>
                                            </td>

                                            <td>{ticket.updated}</td>

                                            <td>
                                                <button
                                                    className="history-view-button"
                                                    onClick={() => setSelectedTicket(ticket)}
                                                >
                                                    View History
                                                </button>
                                            </td>

                                        </tr>

                                    ))}

                                </tbody>

                            </table>

                            {filteredTickets.length === 0 && (
                                <div className="history-empty">
                                    <h3>No Tickets Found</h3>
                                    <p>Try changing your search or status filter.</p>
                                </div>
                            )}

                        </div>

                        <div className="history-table-footer">
                            Showing {filteredTickets.length} of {tickets.length} tickets
                        </div>

                    </section>

                </section>

            </main>

            {/* Ticket Timeline Modal */}

            {selectedTicket && (

                <div className="history-modal-overlay">

                    <div className="history-modal">

                        <div className="history-modal-header">
                            <div>
                                <p className="manager-eyebrow">
                                    TICKET HISTORY
                                </p>
                                <h2>Ticket #{selectedTicket.id}</h2>
                                <p>{selectedTicket.title}</p>
                            </div>

                            <button
                                className="history-close-button"
                                onClick={() => setSelectedTicket(null)}
                            >
                                ×
                            </button>
                        </div>

                        <div className="history-ticket-info">
                            <div>
                                <small>Current Status</small>
                                <strong>
                                    {selectedTicket.status.replace("_", " ")}
                                </strong>
                            </div>

                            <div>
                                <small>Unit</small>
                                <strong>{selectedTicket.unit}</strong>
                            </div>

                            <div>
                                <small>Technician</small>
                                <strong>{selectedTicket.technician}</strong>
                            </div>
                        </div>

                        <h3 className="history-timeline-title">
                            Activity Timeline
                        </h3>

                        <div className="history-timeline">

                            {sampleEvents.map((event, index) => (

                                <div className="history-event" key={index}>

                                    <div className={`history-event-icon ${event.type}`}>
                                        {index + 1}
                                    </div>

                                    <div className="history-event-content">
                                        <h4>{event.title}</h4>
                                        <p>{event.description}</p>
                                        <small>
                                            {event.actor} · {event.date}
                                        </small>
                                    </div>

                                </div>

                            ))}

                        </div>

                        <button
                            className="history-modal-done"
                            onClick={() => setSelectedTicket(null)}
                        >
                            Close
                        </button>

                    </div>

                </div>

            )}

        </div>
    );
}

export default TicketHistory;
