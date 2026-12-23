import { useCallback, useEffect, useState } from "react";

import { useAuth } from "../context/AuthContext";
import ManagerSidebar from "../components/layout/ManagerSidebar";

import {
    getManagerMaintenanceTickets,
    getAvailableTechnicians,
    assignTechnicianToTicket
} from "../modules/tickets/services/managerMaintenanceService";

import "./Dashboard.css";
import "./ManagerMaintenanceTickets.css";

function ManagerMaintenanceTickets() {

    const { user } = useAuth();

    const [tickets, setTickets] = useState([]);
    const [technicians, setTechnicians] = useState([]);
    const [selectedTicket, setSelectedTicket] = useState(null);
    const [selectedTechnician, setSelectedTechnician] = useState("");

    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false);

    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const [showDetails, setShowDetails] = useState(false);


    // Load manager maintenance tickets
    const loadTickets = useCallback(async () => {

        setLoading(true);
        setError("");

        try {

            const data = await getManagerMaintenanceTickets();

            setTickets(Array.isArray(data) ? data : []);

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to load maintenance tickets."
            );

        } finally {

            setLoading(false);

        }

    }, []);


    useEffect(() => {

        loadTickets();

    }, [loadTickets]);


    // Open ticket details
    const handleViewDetails = async (ticket) => {

        setSelectedTicket(ticket);
        setSelectedTechnician("");
        setTechnicians([]);

        setError("");
        setNotice("");

        setShowDetails(true);

        if (ticket.ticketStatus !== "OPEN") {
            return;
        }

        try {

            const data = await getAvailableTechnicians(ticket.id);

            setTechnicians(Array.isArray(data) ? data : []);

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to load available technicians."
            );

        }

    };


    // Assign technician
    const handleAssign = async (event) => {

        event.preventDefault();

        if (!selectedTicket || !selectedTechnician) {

            setError("Please select a technician.");

            return;

        }

        setProcessing(true);
        setError("");
        setNotice("");

        try {

            await assignTechnicianToTicket(
                selectedTicket.id,
                selectedTechnician
            );

            setNotice(
                "Technician assigned successfully! Notification sent."
            );

            setShowDetails(false);
            setSelectedTicket(null);
            setSelectedTechnician("");

            await loadTickets();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to assign technician."
            );

        } finally {

            setProcessing(false);

        }

    };


    // Status CSS class
    const getStatusClass = (status) => {

        return String(status || "OPEN").toLowerCase();

    };


    return (

        <div className="manager-dashboard">

            {/* SHARED MANAGER SIDEBAR */}

            <ManagerSidebar activePage="maintenance" />


            {/* Main Content */}

            <main className="manager-main">

                <header className="manager-topbar">

                    <div>

                        <p className="manager-breadcrumb">
                            Workspace / Maintenance Tickets
                        </p>

                        <h1>Maintenance Management</h1>

                    </div>

                    <div className="manager-topbar-user">

                        <span className="manager-online-dot"></span>

                        {user?.firstName} {user?.lastName}

                    </div>

                </header>


                <section className="manager-page-content">

                    <div className="manager-ticket-welcome">

                        <div>

                            <p className="manager-eyebrow">
                                MAINTENANCE MANAGEMENT
                            </p>

                            <h2>Resident Maintenance Requests</h2>

                            <p>
                                Review maintenance issues and assign technicians.
                            </p>

                        </div>

                        <button
                            className="manager-refresh-button"
                            onClick={loadTickets}
                            disabled={loading}
                        >
                            ↻ Refresh
                        </button>

                    </div>


                    {error && (

                        <div className="manager-alert error">
                            {error}
                        </div>

                    )}


                    {notice && (

                        <div className="manager-alert success">
                            {notice}
                        </div>

                    )}


                    {/* Ticket Statistics */}

                    <div className="manager-ticket-stats">

                        <div className="manager-ticket-stat-card">

                            <span>Total Tickets</span>

                            <strong>{tickets.length}</strong>

                        </div>

                        <div className="manager-ticket-stat-card">

                            <span>Open</span>

                            <strong>
                                {tickets.filter(
                                    ticket => ticket.ticketStatus === "OPEN"
                                ).length}
                            </strong>

                        </div>

                        <div className="manager-ticket-stat-card">

                            <span>Assigned</span>

                            <strong>
                                {tickets.filter(
                                    ticket => ticket.ticketStatus === "ASSIGNED"
                                ).length}
                            </strong>

                        </div>

                        <div className="manager-ticket-stat-card">

                            <span>Completed</span>

                            <strong>
                                {tickets.filter(
                                    ticket => ticket.ticketStatus === "COMPLETED"
                                ).length}
                            </strong>

                        </div>

                    </div>


                    {/* Tickets */}

                    <section className="manager-ticket-panel">

                        <div className="manager-ticket-panel-heading">

                            <div>

                                <p className="manager-eyebrow">
                                    REQUEST MANAGEMENT
                                </p>

                                <h2>Maintenance Tickets</h2>

                                <p>
                                    View resident issues and manage technician assignments.
                                </p>

                            </div>

                        </div>


                        {loading && (

                            <div className="manager-ticket-empty">
                                Loading maintenance tickets...
                            </div>

                        )}


                        {!loading && tickets.length === 0 && (

                            <div className="manager-ticket-empty">

                                <div>🛠</div>

                                <h3>No Maintenance Requests</h3>

                                <p>
                                    New resident maintenance requests will appear here.
                                </p>

                            </div>

                        )}


                        {!loading && tickets.length > 0 && (

                            <div className="manager-ticket-table-wrapper">

                                <table className="manager-ticket-table">

                                    <thead>

                                        <tr>

                                            <th>Ticket</th>
                                            <th>Resident</th>
                                            <th>Property / Unit</th>
                                            <th>Priority</th>
                                            <th>Status</th>
                                            <th>Technician</th>
                                            <th>Action</th>

                                        </tr>

                                    </thead>

                                    <tbody>

                                        {tickets.map(ticket => (

                                            <tr key={ticket.id}>

                                                <td>

                                                    <strong>
                                                        #{ticket.id}
                                                    </strong>

                                                    <span className="manager-ticket-title">
                                                        {ticket.title}
                                                    </span>

                                                </td>

                                                <td>
                                                    {ticket.residentName}
                                                </td>

                                                <td>

                                                    <strong>
                                                        {ticket.propertyName}
                                                    </strong>

                                                    <span className="manager-ticket-title">
                                                        Unit {ticket.unitNumber}
                                                    </span>

                                                </td>

                                                <td>

                                                    <span
                                                        className={`manager-ticket-priority ${String(ticket.priority).toLowerCase()}`}
                                                    >
                                                        {ticket.priority}
                                                    </span>

                                                </td>

                                                <td>

                                                    <span
                                                        className={`manager-ticket-status ${getStatusClass(ticket.ticketStatus)}`}
                                                    >
                                                        {ticket.ticketStatus}
                                                    </span>

                                                </td>

                                                <td>
                                                    {ticket.technicianName || "Not assigned"}
                                                </td>

                                                <td>

                                                    <button
                                                        className="manager-view-ticket-button"
                                                        onClick={() => handleViewDetails(ticket)}
                                                    >
                                                        View Details
                                                    </button>

                                                </td>

                                            </tr>

                                        ))}

                                    </tbody>

                                </table>

                            </div>

                        )}

                    </section>

                </section>

            </main>


            {/* Ticket Details Modal */}

            {showDetails && selectedTicket && (

                <div className="manager-ticket-modal-overlay">

                    <div className="manager-ticket-modal">

                        <div className="manager-ticket-modal-header">

                            <div>

                                <p className="manager-eyebrow">
                                    TICKET #{selectedTicket.id}
                                </p>

                                <h2>
                                    {selectedTicket.title}
                                </h2>

                            </div>

                            <button
                                className="manager-ticket-close"
                                onClick={() => setShowDetails(false)}
                            >
                                ×
                            </button>

                        </div>


                        <div className="manager-ticket-details">

                            <div className="manager-ticket-detail-row">

                                <span>Resident</span>

                                <strong>
                                    {selectedTicket.residentName}
                                </strong>

                            </div>

                            <div className="manager-ticket-detail-row">

                                <span>Property</span>

                                <strong>
                                    {selectedTicket.propertyName}
                                </strong>

                            </div>

                            <div className="manager-ticket-detail-row">

                                <span>Unit</span>

                                <strong>
                                    {selectedTicket.unitNumber}
                                </strong>

                            </div>

                            <div className="manager-ticket-detail-row">

                                <span>Category</span>

                                <strong>
                                    {selectedTicket.category}
                                </strong>

                            </div>

                            <div className="manager-ticket-detail-row">

                                <span>Priority</span>

                                <strong>
                                    {selectedTicket.priority}
                                </strong>

                            </div>

                            <div className="manager-ticket-detail-row">

                                <span>Status</span>

                                <strong>
                                    {selectedTicket.ticketStatus}
                                </strong>

                            </div>

                        </div>


                        {/* Issue Description */}

                        <div className="manager-ticket-description">

                            <h3>Issue Description</h3>

                            <p>
                                {selectedTicket.description}
                            </p>

                        </div>


                        {/* Technician Rejection Reason */}

                        {selectedTicket.rejectionReason && (

                            <div className="manager-ticket-rejection-info">

                                <h3>
                                    ⚠ Technician Rejection Reason
                                </h3>

                                <p>
                                    {selectedTicket.rejectionReason}
                                </p>

                                <small>
                                    The previously assigned technician rejected
                                    this maintenance request. Please assign
                                    another technician.
                                </small>

                            </div>

                        )}


                        {/* Uploaded Photo Information */}

                        {selectedTicket.photoPath && (

                            <div className="manager-ticket-photo-info">

                                📎 Resident uploaded an issue photo.

                                <p>
                                    Stored path: {selectedTicket.photoPath}
                                </p>

                            </div>

                        )}


                        {/* Assign Technician */}

                        {selectedTicket.ticketStatus === "OPEN" && (

                            <form
                                className="manager-ticket-assign-form"
                                onSubmit={handleAssign}
                            >

                                <h3>Assign Technician</h3>

                                <p>
                                    Select an accepted technician assigned to this property.
                                </p>

                                <select
                                    value={selectedTechnician}
                                    onChange={e => setSelectedTechnician(e.target.value)}
                                    required
                                >

                                    <option value="">
                                        Select Technician
                                    </option>

                                    {technicians.map(technician => (

                                        <option
                                            key={technician.technicianId}
                                            value={technician.technicianId}
                                        >

                                            {technician.firstName} {technician.lastName}
                                            {" - "}
                                            {technician.specialization}
                                            {" - "}
                                            {technician.experienceYears} years

                                        </option>

                                    ))}

                                </select>


                                {technicians.length === 0 && (

                                    <p className="manager-no-technicians">
                                        No accepted technicians are available for this property.
                                    </p>

                                )}


                                <button
                                    type="submit"
                                    disabled={
                                        processing ||
                                        technicians.length === 0
                                    }
                                >

                                    {processing
                                        ? "Assigning..."
                                        : "Assign Technician"}

                                </button>

                            </form>

                        )}


                        {/* Existing Assignment Information */}

                        {selectedTicket.ticketStatus !== "OPEN" && (

                            <div className="manager-ticket-assigned-info">

                                <h3>Assignment Information</h3>

                                <p>
                                    Assigned Technician:{" "}
                                    <strong>
                                        {selectedTicket.technicianName || "Not available"}
                                    </strong>
                                </p>

                                <p>
                                    This ticket is currently {selectedTicket.ticketStatus}.
                                </p>

                            </div>

                        )}

                    </div>

                </div>

            )}

        </div>

    );

}

export default ManagerMaintenanceTickets;