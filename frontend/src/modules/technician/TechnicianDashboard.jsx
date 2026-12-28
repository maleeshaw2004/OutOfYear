import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import TechnicianSidebar from "./TechnicianSidebar";

import {
    getMyAssignments,
    respondToAssignment
} from "./services/technicianService";

import "./TechnicianDashboard.css";

function TechnicianDashboard() {

    const { user } = useAuth();

    const location = useLocation();

    const activeSection =
        location.hash.replace("#", "") || "overview";

    const [assignments, setAssignments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState(null);

    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    // Rejection modal states
    const [showRejectModal, setShowRejectModal] = useState(false);
    const [selectedAssignment, setSelectedAssignment] = useState(null);
    const [rejectionReason, setRejectionReason] = useState("");
    const [reasonError, setReasonError] = useState("");

    const loadAssignments = useCallback(async () => {

        setLoading(true);
        setError("");

        try {

            const data = await getMyAssignments();
            setAssignments(Array.isArray(data) ? data : []);

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to load assignment requests."
            );

        } finally {

            setLoading(false);

        }

    }, []);

    useEffect(() => {
        const timer = window.setTimeout(loadAssignments, 0);
        return () => window.clearTimeout(timer);
    }, [loadAssignments]);

    // Accept assignment
    const handleAccept = async (assignmentId) => {

        if (!window.confirm(
            "Are you sure you want to accept this assignment?"
        )) {
            return;
        }

        setProcessingId(assignmentId);
        setError("");
        setNotice("");

        try {

            await respondToAssignment(
                assignmentId,
                "ACCEPTED"
            );

            setNotice("Assignment accepted successfully.");

            await loadAssignments();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to accept assignment."
            );

        } finally {

            setProcessingId(null);

        }

    };

    // Open rejection modal
    const openRejectModal = (assignment) => {

        setSelectedAssignment(assignment);
        setRejectionReason("");
        setReasonError("");
        setShowRejectModal(true);

    };

    // Close rejection modal
    const closeRejectModal = () => {

        if (processingId !== null) return;

        setShowRejectModal(false);
        setSelectedAssignment(null);
        setRejectionReason("");
        setReasonError("");

    };

    // Reject assignment
    const handleReject = async (event) => {

        event.preventDefault();

        if (!selectedAssignment) return;

        const reason = rejectionReason.trim();

        if (!reason) {

            setReasonError("Please enter a rejection reason.");
            return;

        }

        if (reason.length > 500) {

            setReasonError(
                "Rejection reason cannot exceed 500 characters."
            );

            return;

        }

        setProcessingId(selectedAssignment.assignmentId);
        setError("");
        setNotice("");
        setReasonError("");

        try {

            await respondToAssignment(
                selectedAssignment.assignmentId,
                "REJECTED",
                reason
            );

            setNotice("Assignment rejected successfully.");

            setShowRejectModal(false);
            setSelectedAssignment(null);
            setRejectionReason("");

            await loadAssignments();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to reject assignment."
            );

        } finally {

            setProcessingId(null);

        }

    };

    const pendingCount = assignments.filter(
        item => item.status === "PENDING"
    ).length;

    const acceptedCount = assignments.filter(
        item => item.status === "ACCEPTED"
    ).length;

    const rejectedCount = assignments.filter(
        item => item.status === "REJECTED"
    ).length;

    return (

        <div className="technician-dashboard">

            {/* SHARED SIDEBAR */}

            <TechnicianSidebar pendingCount={pendingCount} />

            {/* MAIN */}

            <main className="technician-main">

                <header className="technician-topbar">

                    <div>
                        <p>Workspace / Overview</p>
                        <h1>Technician Dashboard</h1>
                    </div>

                    <div className="technician-topbar-user">
                        <span></span>
                        {user?.firstName} {user?.lastName}
                    </div>

                </header>

                <section
                    className="technician-content"
                    id="overview"
                >

                    {/* OVERVIEW CONTENT */}

                    {activeSection === "overview" && (

                        <>

                            {/* WELCOME */}

                            <div className="technician-welcome">

                                <div>

                                    <p className="technician-eyebrow">
                                        YOUR WORKSPACE
                                    </p>

                                    <h2>
                                        Welcome back, {user?.firstName}!
                                    </h2>

                                    <p>
                                        Manage your property assignments and requests.
                                    </p>

                                </div>

                                <button
                                    className="technician-refresh"
                                    onClick={loadAssignments}
                                    disabled={loading}
                                >
                                    ↻ Refresh
                                </button>

                            </div>

                            {/* STATISTICS */}

                            <div className="technician-stat-grid">

                                <div className="technician-stat-card">

                                    <span className="purple">♧</span>

                                    <div>
                                        <p>Pending Requests</p>
                                        <strong>
                                            {loading ? "—" : pendingCount}
                                        </strong>
                                    </div>

                                </div>

                                <div className="technician-stat-card">

                                    <span className="blue">✓</span>

                                    <div>
                                        <p>Accepted Assignments</p>
                                        <strong>
                                            {loading ? "—" : acceptedCount}
                                        </strong>
                                    </div>

                                </div>

                                <div className="technician-stat-card">

                                    <span className="orange">✕</span>

                                    <div>
                                        <p>Rejected Assignments</p>
                                        <strong>
                                            {loading ? "—" : rejectedCount}
                                        </strong>
                                    </div>

                                </div>

                            </div>

                            {/* ALERTS */}

                            {error && (
                                <div className="technician-alert error">
                                    {error}
                                </div>
                            )}

                            {notice && (
                                <div className="technician-alert success">
                                    {notice}
                                </div>
                            )}

                        </>

                    )}

                    {/* ASSIGNMENTS */}

                    {activeSection === "assignments" && (

                        <section
                            className="technician-panel"
                            id="assignments"
                        >

                            <div className="technician-panel-heading">

                                <div>

                                    <p className="technician-eyebrow">
                                        PROPERTY MANAGEMENT
                                    </p>

                                    <h2>Assignment Requests</h2>

                                    <p>
                                        Review requests sent by property managers.
                                    </p>

                                </div>

                                <span className="technician-pending-pill">
                                    {pendingCount} Pending
                                </span>

                            </div>

                            {loading ? (

                                <div className="technician-empty">
                                    Loading assignments...
                                </div>

                            ) : assignments.length === 0 ? (

                                <div className="technician-empty">

                                    <div>♧</div>

                                    <h3>No Assignment Requests</h3>

                                    <p>
                                        New property assignment requests will appear here.
                                    </p>

                                </div>

                            ) : (

                                <div className="technician-table-wrap">

                                    <table className="technician-table">

                                        <thead>

                                            <tr>
                                                <th>PROPERTY</th>
                                                <th>MANAGER</th>
                                                <th>ASSIGNED DATE</th>
                                                <th>STATUS</th>
                                                <th>ACTIONS</th>
                                            </tr>

                                        </thead>

                                        <tbody>

                                            {assignments.map(item => (

                                                <tr key={item.assignmentId}>

                                                    <td>
                                                        <strong>
                                                            {item.propertyName}
                                                        </strong>
                                                    </td>

                                                    <td>
                                                        {item.managerName}
                                                    </td>

                                                    <td>
                                                        {item.assignedAt
                                                            ? new Date(
                                                                item.assignedAt
                                                            ).toLocaleDateString()
                                                            : "—"}
                                                    </td>

                                                    <td>

                                                        <span
                                                            className={`technician-status ${item.status.toLowerCase()}`}
                                                        >
                                                            {item.status}
                                                        </span>

                                                    </td>

                                                    <td>

                                                        {item.status === "PENDING" ? (

                                                            <div className="technician-actions">

                                                                <button
                                                                    className="technician-accept"
                                                                    disabled={
                                                                        processingId === item.assignmentId
                                                                    }
                                                                    onClick={() =>
                                                                        handleAccept(
                                                                            item.assignmentId
                                                                        )
                                                                    }
                                                                >
                                                                    Accept
                                                                </button>

                                                                <button
                                                                    className="technician-reject"
                                                                    disabled={
                                                                        processingId === item.assignmentId
                                                                    }
                                                                    onClick={() =>
                                                                        openRejectModal(item)
                                                                    }
                                                                >
                                                                    Reject
                                                                </button>

                                                            </div>

                                                        ) : (

                                                            <span className="technician-completed">
                                                                Responded
                                                            </span>

                                                        )}

                                                    </td>

                                                </tr>

                                            ))}

                                        </tbody>

                                    </table>

                                </div>

                            )}

                        </section>

                    )}

                    {/* MY PROPERTIES */}

                    {activeSection === "properties" && (

                        <section
                            className="technician-panel technician-properties"
                            id="properties"
                        >

                            <div className="technician-panel-heading">

                                <div>

                                    <p className="technician-eyebrow">
                                        MY WORKSPACE
                                    </p>

                                    <h2>My Properties</h2>

                                    <p>
                                        Properties where your assignments are accepted.
                                    </p>

                                </div>

                            </div>

                            <div className="technician-property-grid">

                                {assignments
                                    .filter(item => item.status === "ACCEPTED")
                                    .map(item => (

                                        <article
                                            className="technician-property-card"
                                            key={item.assignmentId}
                                        >

                                            <div>⌂</div>

                                            <h3>
                                                {item.propertyName}
                                            </h3>

                                            <p>
                                                Manager: {item.managerName}
                                            </p>

                                            <span>ACCEPTED</span>

                                        </article>

                                    ))}

                                {acceptedCount === 0 && (

                                    <p className="technician-empty-property">
                                        No accepted properties yet.
                                    </p>

                                )}

                            </div>

                        </section>

                    )}

                </section>

            </main>

            {/* REJECTION MODAL */}

            {showRejectModal && selectedAssignment && (

                <div
                    className="assignment-modal-overlay"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            closeRejectModal();
                        }
                    }}
                >

                    <div
                        className="assignment-rejection-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="reject-assignment-title"
                    >

                        <div className="assignment-modal-header">

                            <div>
                                <p className="technician-eyebrow">
                                    ASSIGNMENT RESPONSE
                                </p>

                                <h2 id="reject-assignment-title">
                                    Reject Assignment
                                </h2>
                            </div>

                            <button
                                type="button"
                                className="assignment-modal-close"
                                onClick={closeRejectModal}
                                disabled={processingId !== null}
                                aria-label="Close"
                            >
                                ×
                            </button>

                        </div>

                        <p className="assignment-modal-description">
                            You are rejecting the assignment for{" "}
                            <strong>
                                {selectedAssignment.propertyName}
                            </strong>.
                            Please provide a reason for the manager.
                        </p>

                        <form onSubmit={handleReject}>

                            <label
                                htmlFor="rejectionReason"
                                className="assignment-reason-label"
                            >
                                Reason for Rejection
                                <span>*</span>
                            </label>

                            <textarea
                                id="rejectionReason"
                                value={rejectionReason}
                                onChange={(event) => {
                                    setRejectionReason(event.target.value);
                                    setReasonError("");
                                }}
                                placeholder="Explain why you cannot accept this assignment..."
                                rows="5"
                                maxLength="500"
                                required
                                disabled={processingId !== null}
                            />

                            <div className="assignment-reason-footer">

                                <span>
                                    {rejectionReason.length}/500 characters
                                </span>

                                {reasonError && (
                                    <p className="assignment-reason-error">
                                        {reasonError}
                                    </p>
                                )}

                            </div>

                            <div className="assignment-modal-actions">

                                <button
                                    type="button"
                                    className="assignment-cancel-button"
                                    onClick={closeRejectModal}
                                    disabled={processingId !== null}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="assignment-confirm-reject"
                                    disabled={
                                        processingId !== null ||
                                        !rejectionReason.trim()
                                    }
                                >
                                    {processingId !== null
                                        ? "Submitting..."
                                        : "Confirm Rejection"}
                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

        </div>

    );

}

export default TechnicianDashboard;
