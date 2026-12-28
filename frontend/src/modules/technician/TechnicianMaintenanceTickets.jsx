import api from "../../lib/api";
import { useManagerList } from "../manager/hooks/useManagerList";
import { useCallback, useEffect, useState } from "react";
import TechnicianSidebar from "./TechnicianSidebar";
import { Link, useParams } from "react-router-dom";
import TechnicianJobActions from "./TechnicianJobActions";

import {
    getMyMaintenanceTickets,
    updateMaintenanceTicketStatus,
    rejectMaintenanceTicket
} from "./services/technicianService";

import "./TechnicianMaintenanceTickets.css";

function TechnicianMaintenanceTickets() {
    const { id } = useParams();

    const [tickets, setTickets] = useState([]);

    const [loading, setLoading] = useState(true);

    const [processingId, setProcessingId] = useState(null);

    const [error, setError] = useState("");

    const [notice, setNotice] = useState("");

    // Reject ticket states
    const [showRejectForm, setShowRejectForm] = useState(null);

    const [rejectionReason, setRejectionReason] = useState("");


    // Load maintenance tickets
    const loadTickets = useCallback(async () => {

        setLoading(true);
        setError("");

        try {

            const data = await getMyMaintenanceTickets();

            setTickets(Array.isArray(data) ? data.filter(ticket => String(ticket.id) === id) : []);

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to load maintenance tickets."
            );

        } finally {

            setLoading(false);

        }

    }, [id]);


    useEffect(() => {

        const timer = window.setTimeout(loadTickets, 0);
        return () => window.clearTimeout(timer);

    }, [loadTickets]);


    // Start work / Complete maintenance ticket
    const handleStatusUpdate = async (ticketId, status) => {

        const action = status === "IN_PROGRESS"
            ? "start working on"
            : "complete";

        if (!window.confirm(
            `Are you sure you want to ${action} ticket #${ticketId}?`
        )) {
            return;
        }

        setProcessingId(ticketId);
        setError("");
        setNotice("");

        try {

            await updateMaintenanceTicketStatus(ticketId, status);

            setNotice(
                status === "IN_PROGRESS"
                    ? "Maintenance work started successfully."
                    : "Maintenance ticket completed successfully."
            );

            await loadTickets();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to update ticket status."
            );

        } finally {

            setProcessingId(null);

        }

    };


    // Reject maintenance ticket
    const handleRejectTicket = async (ticketId) => {

        const reason = rejectionReason.trim();

        // Validate rejection reason
        if (!reason) {

            setError("Please enter a rejection reason.");

            return;
        }

        if (reason.length > 500) {

            setError("Rejection reason cannot exceed 500 characters.");

            return;
        }

        // Confirm rejection
        if (!window.confirm(
            `Are you sure you want to reject ticket #${ticketId}?`
        )) {
            return;
        }

        setProcessingId(ticketId);

        setError("");
        setNotice("");

        try {

            // Send rejection reason to backend
            await rejectMaintenanceTicket(ticketId, reason);

            setNotice(
                "Maintenance ticket rejected successfully. Manager has been notified."
            );

            // Close rejection form
            setShowRejectForm(null);

            setRejectionReason("");

            // Refresh ticket list
            await loadTickets();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to reject maintenance ticket."
            );

        } finally {

            setProcessingId(null);

        }

    };


    // Status CSS class
    const getStatusClass = (status) => {

        return status?.toLowerCase().replace("_", "-") || "open";

    };


    // Get uploaded photo URL
    const getPhotoUrl = (photoPath) => {

        if (!photoPath) return null;

        const fileName = photoPath.split(/[\\/]/).pop();

        return `http://localhost:8080/uploads/maintenance-tickets/${encodeURIComponent(fileName)}`;

    };


    return (

        <div className="technician-dashboard">

            {/* Shared Technician Sidebar */}
            <TechnicianSidebar />

            {/* Main Content */}
            <main className="technician-main">

                <div className="technician-tickets-page">

                    {/* Page Header */}

                    <div className="technician-tickets-header">

                        <div>

                            <span className="technician-tickets-eyebrow">
                                MAINTENANCE WORKSPACE
                            </span>

                            <h1>Job Details</h1>
                            <Link to="/technician/maintenance-tickets">← Back to My Worklist</Link>

                            <p>
                                View and manage maintenance tasks assigned to you.
                            </p>

                        </div>

                        <button
                            className="technician-ticket-refresh"
                            onClick={loadTickets}
                            disabled={loading}
                        >
                            ↻ Refresh
                        </button>

                    </div>


                    {/* Success Message */}

                    {notice && (

                        <div className="technician-ticket-notice">
                            {notice}
                        </div>

                    )}


                    {/* Error Message */}

                    {error && (

                        <div className="technician-ticket-error">
                            {error}
                        </div>

                    )}


                    {/* Loading / Empty / Ticket List */}

                    {loading ? (

                        <div className="technician-ticket-loading">
                            Loading maintenance tickets...
                        </div>

                    ) : tickets.length === 0 ? (

                        <div className="technician-ticket-empty">

                            <div className="technician-ticket-empty-icon">
                                ✓
                            </div>

                            <h2>No Maintenance Tickets</h2>

                            <p>
                                You currently have no maintenance tickets assigned to you.
                            </p>

                        </div>

                    ) : (

                        <div className="technician-ticket-list">

                            {tickets.map((ticket) => (

                                <article
                                    className="technician-ticket-card"
                                    key={ticket.id}
                                >

                                    {/* Ticket Header */}

                                    <div className="technician-ticket-card-top">

                                        <div>

                                            <span className="technician-ticket-number">
                                                TICKET #{ticket.id}
                                            </span>

                                            <h2>{ticket.title}</h2>

                                        </div>

                                        <span
                                            className={`technician-ticket-status ${getStatusClass(ticket.ticketStatus)}`}
                                        >
                                            {ticket.ticketStatus?.replaceAll("_", " ")}
                                        </span>

                                    </div>


                                    {/* Ticket Description */}

                                    <p className="technician-ticket-description">
                                        {ticket.description}
                                    </p>


                                    {/* Ticket Details */}

                                    <div className="technician-ticket-details">

                                        <div>
                                            <small>Category</small>
                                            <strong>{ticket.category}</strong>
                                        </div>

                                        <div>
                                            <small>Priority</small>
                                            <strong>{ticket.priority}</strong>
                                        </div>

                                        <div>
                                            <small>Property</small>
                                            <strong>{ticket.propertyName}</strong>
                                        </div>

                                        <div>
                                            <small>Unit</small>
                                            <strong>{ticket.unitNumber}</strong>
                                        </div>

                                        <div>
                                            <small>Resident</small>
                                            <strong>{ticket.residentName}</strong>
                                        </div>

                                    </div>


                                    {/* Uploaded Photo */}

                                    {ticket.photoPath && (

                                        <div className="technician-ticket-photo">

                                            <a
                                                href={getPhotoUrl(ticket.photoPath)}
                                                target="_blank"
                                                rel="noreferrer"
                                            >
                                                View uploaded issue photo
                                            </a>

                                        </div>

                                    )}


                                    {/* Ticket Footer and Actions */}

                                    <div className="technician-ticket-footer">

                                        <span>
                                            Submitted: {
                                                ticket.createdAt
                                                    ? new Date(ticket.createdAt).toLocaleString()
                                                    : "N/A"
                                            }
                                        </span>


                                        <div className="technician-ticket-actions">

                                            {/* ASSIGNED Ticket Actions */}

                                            {ticket.ticketStatus === "ASSIGNED" && (

                                                <>

                                                    <button
                                                        type="button"
                                                        className="technician-ticket-start"
                                                        disabled={processingId === ticket.id}
                                                        onClick={() =>
                                                            handleStatusUpdate(
                                                                ticket.id,
                                                                "IN_PROGRESS"
                                                            )
                                                        }
                                                    >
                                                        {processingId === ticket.id
                                                            ? "Updating..."
                                                            : "Start Work"}
                                                    </button>


                                                    <button
                                                        type="button"
                                                        className="technician-ticket-reject"
                                                        disabled={processingId === ticket.id}
                                                        onClick={() => {

                                                            setShowRejectForm(ticket.id);

                                                            setRejectionReason("");

                                                            setError("");
                                                            setNotice("");

                                                        }}
                                                    >
                                                        Reject Ticket
                                                    </button>

                                                </>

                                            )}


                                            {ticket.ticketStatus === "IN_PROGRESS" && <SubmitReview
                                                ticketId={ticket.id} onSubmitted={loadTickets} />}
                                            {ticket.ticketStatus === "PENDING_REVIEW" && <p>Waiting for manager review.</p>}

                                            {/* COMPLETED Ticket */}

                                            {ticket.ticketStatus === "COMPLETED" && (

                                                <span className="technician-ticket-finished">
                                                    ✓ Work Completed
                                                </span>

                                            )}

                                        </div>

                                    </div>

                                    <TechnicianJobActions key={ticket.id} ticket={ticket} refresh={loadTickets} />

                                    {/* Reject Ticket Form */}

                                    {showRejectForm === ticket.id && (

                                        <div className="technician-ticket-reject-form">

                                            <h3>Reject Maintenance Ticket</h3>

                                            <p>
                                                Please provide a reason for rejecting this maintenance ticket.
                                            </p>

                                            <textarea
                                                value={rejectionReason}
                                                onChange={(event) =>
                                                    setRejectionReason(event.target.value)
                                                }
                                                placeholder="Enter your rejection reason..."
                                                maxLength={500}
                                                rows={4}
                                                required
                                            />


                                            {/* Character Count */}

                                            <div className="technician-reject-character-count">
                                                {rejectionReason.length}/500 characters
                                            </div>


                                            {/* Form Buttons */}

                                            <div className="technician-reject-form-actions">

                                                <button
                                                    type="button"
                                                    className="technician-reject-cancel"
                                                    disabled={processingId === ticket.id}
                                                    onClick={() => {

                                                        setShowRejectForm(null);

                                                        setRejectionReason("");

                                                        setError("");

                                                    }}
                                                >
                                                    Cancel
                                                </button>


                                                <button
                                                    type="button"
                                                    className="technician-reject-submit"
                                                    disabled={
                                                        processingId === ticket.id ||
                                                        !rejectionReason.trim()
                                                    }
                                                    onClick={() =>
                                                        handleRejectTicket(ticket.id)
                                                    }
                                                >
                                                    {processingId === ticket.id
                                                        ? "Rejecting..."
                                                        : "Submit Rejection"}
                                                </button>

                                            </div>

                                        </div>

                                    )}

                                </article>

                            ))}

                        </div>

                    )}

                </div>

            </main>

        </div>

    );

}

export default TechnicianMaintenanceTickets;

function SubmitReview({ ticketId, onSubmitted }) {
    const load = useCallback(async () => {
        const response = await api.get("/technician/maintenance-tickets/" + ticketId + "/reviews");
        return response.data;
    }, [ticketId]);
    const reviews = useManagerList(load, "Could not load the manager's review notes.");
    const [notes, setNotes] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function submit(event) {
        event.preventDefault();
        setError("");
        if (!notes.trim()) { setError("Enter the work completed."); return; }
        setBusy(true);
        try {
            await api.post("/technician/maintenance-tickets/" + ticketId + "/review", { notes });
            await onSubmitted();
        } catch (failure) {
            setError(failure.response?.data?.message || "Could not submit this repair for review.");
        } finally {
            setBusy(false);
        }
    }

    return <form onSubmit={submit}>
        {reviews.error && <p role="alert">{reviews.error} <button type="button" onClick={reviews.refresh}>Retry</button></p>}
        {reviews.items[0]?.decision === "RETURNED" && <p>Manager requested changes: {reviews.items[0].managerNotes}</p>}
        <label>Work completed
            <textarea required maxLength={2000} value={notes} onChange={event => setNotes(event.target.value)} />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="technician-ticket-complete" type="submit" disabled={busy}>Submit for review</button>
    </form>;
}
