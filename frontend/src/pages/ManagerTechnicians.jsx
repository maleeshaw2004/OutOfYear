import { useCallback, useEffect, useState } from "react";

import { useAuth } from "../context/AuthContext";
import ManagerSidebar from "../components/layout/ManagerSidebar";

import {
    getManagerUnits,
    getRegisteredTechnicians,
    assignTechnician,
    getTechnicianAssignments
} from "../modules/auth/services/managerService";

import "./Dashboard.css";
import "./ManagerTechnicians.css";

function ManagerTechnicians() {

    const { user } = useAuth();

    const [technicians, setTechnicians] = useState([]);
    const [units, setUnits] = useState([]);
    const [assignments, setAssignments] = useState([]);

    const [technicianId, setTechnicianId] = useState("");
    const [propertyId, setPropertyId] = useState("");

    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false);

    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    // Selected rejected assignment for viewing reason
    const [selectedRejectedAssignment, setSelectedRejectedAssignment] =
        useState(null);

    // Load manager data
    const loadData = useCallback(async () => {

        setLoading(true);
        setError("");

        try {

            const [technicianData, unitData, assignmentData] =
                await Promise.all([
                    getRegisteredTechnicians(),
                    getManagerUnits(),
                    getTechnicianAssignments()
                ]);

            setTechnicians(technicianData);
            setUnits(unitData);
            setAssignments(assignmentData);

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to load technician information."
            );

        } finally {

            setLoading(false);

        }

    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    // Assign technician to property
    const handleAssign = async (event) => {

        event.preventDefault();

        if (!technicianId || !propertyId) {

            setError("Please select a technician and property.");
            return;

        }

        setProcessing(true);
        setError("");
        setNotice("");

        try {

            await assignTechnician(
                Number(technicianId),
                Number(propertyId)
            );

            setNotice(
                "Technician assignment request sent successfully!"
            );

            setTechnicianId("");
            setPropertyId("");

            await loadData();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to assign technician."
            );

        } finally {

            setProcessing(false);

        }

    };

    // Open rejection reason modal
    const handleViewReason = (assignment) => {

        setSelectedRejectedAssignment(assignment);

    };

    // Close rejection reason modal
    const handleCloseReason = () => {

        setSelectedRejectedAssignment(null);

    };

    return (

        <div className="manager-dashboard">

            {/* SHARED MANAGER SIDEBAR */}

            <ManagerSidebar activePage="technicians" />

            {/* MAIN CONTENT */}

            <main className="manager-main">

                <header className="manager-topbar">

                    <div>

                        <p className="manager-breadcrumb">
                            Workspace / Technicians
                        </p>

                        <h1>Technician Management</h1>

                    </div>

                    <div className="manager-topbar-user">

                        <span className="manager-online-dot"></span>

                        {user?.firstName} {user?.lastName}

                    </div>

                </header>

                <section className="manager-page-content">

                    {/* PAGE HEADING */}

                    <div className="manager-welcome">

                        <div>

                            <p className="manager-eyebrow">
                                TECHNICIAN MANAGEMENT
                            </p>

                            <h2>Manage Technicians</h2>

                            <p>
                                Assign registered technicians to your properties.
                            </p>

                        </div>

                        <button
                            className="manager-refresh-button"
                            onClick={loadData}
                            disabled={loading}
                        >
                            ↻ Refresh
                        </button>

                    </div>

                    {/* ALERTS */}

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

                    {/* ASSIGN TECHNICIAN FORM */}

                    <section className="manager-panel manager-technician-form">

                        <div className="manager-panel-heading">

                            <div>

                                <p className="manager-eyebrow">
                                    NEW ASSIGNMENT
                                </p>

                                <h2>Assign Technician to Property</h2>

                                <p>
                                    Select a technician and one of your properties.
                                </p>

                            </div>

                        </div>

                        <form onSubmit={handleAssign}>

                            <div className="manager-technician-form-grid">

                                <div>

                                    <label>Technician</label>

                                    <select
                                        value={technicianId}
                                        onChange={e =>
                                            setTechnicianId(e.target.value)
                                        }
                                        required
                                    >

                                        <option value="">
                                            Select Technician
                                        </option>

                                        {technicians.map(tech => (

                                            <option
                                                key={tech.technicianId}
                                                value={tech.technicianId}
                                            >
                                                {tech.firstName} {tech.lastName}
                                                {" - "}
                                                {tech.specialization}
                                            </option>

                                        ))}

                                    </select>

                                </div>

                                <div>

                                    <label>Property</label>

                                    <select
                                        value={propertyId}
                                        onChange={e =>
                                            setPropertyId(e.target.value)
                                        }
                                        required
                                    >

                                        <option value="">
                                            Select Property
                                        </option>

                                        {units.map(unit => (

                                            <option
                                                key={unit.propertyId}
                                                value={unit.propertyId}
                                            >
                                                {unit.propertyName}
                                            </option>

                                        ))}

                                    </select>

                                </div>

                            </div>

                            <button
                                type="submit"
                                className="manager-technician-submit"
                                disabled={processing || loading}
                            >

                                {processing
                                    ? "Sending..."
                                    : "Send Assignment Request"}

                            </button>

                        </form>

                    </section>

                    {/* REGISTERED TECHNICIANS */}

                    <section className="manager-panel">

                        <div className="manager-panel-heading">

                            <div>

                                <p className="manager-eyebrow">
                                    REGISTERED USERS
                                </p>

                                <h2>Available Technicians</h2>

                                <p>
                                    Technicians registered in Fixora.
                                </p>

                            </div>

                            <span className="manager-pending-pill">
                                {technicians.length} Technicians
                            </span>

                        </div>

                        {loading ? (

                            <div className="manager-empty-state">
                                Loading technicians...
                            </div>

                        ) : technicians.length === 0 ? (

                            <div className="manager-empty-state">
                                No registered technicians found.
                            </div>

                        ) : (

                            <div className="manager-table-wrap">

                                <table className="manager-applications-table">

                                    <thead>

                                        <tr>
                                            <th>TECHNICIAN</th>
                                            <th>EMAIL</th>
                                            <th>SPECIALIZATION</th>
                                            <th>QUALIFICATION</th>
                                            <th>EXPERIENCE</th>
                                        </tr>

                                    </thead>

                                    <tbody>

                                        {technicians.map(tech => (

                                            <tr key={tech.technicianId}>

                                                <td>

                                                    <strong>
                                                        {tech.firstName} {tech.lastName}
                                                    </strong>

                                                    <div className="manager-table-subtext">
                                                        @{tech.username}
                                                    </div>

                                                </td>

                                                <td>{tech.email}</td>

                                                <td>{tech.specialization}</td>

                                                <td>{tech.qualification}</td>

                                                <td>
                                                    {tech.experienceYears} years
                                                </td>

                                            </tr>

                                        ))}

                                    </tbody>

                                </table>

                            </div>

                        )}

                    </section>

                    {/* ASSIGNMENT HISTORY */}

                    <section className="manager-panel manager-assignment-panel">

                        <div className="manager-panel-heading">

                            <div>

                                <p className="manager-eyebrow">
                                    ASSIGNMENT HISTORY
                                </p>

                                <h2>Technician Assignment Status</h2>

                                <p>
                                    Track technician responses to your requests.
                                </p>

                            </div>

                        </div>

                        {loading ? (

                            <div className="manager-empty-state">
                                Loading assignment history...
                            </div>

                        ) : assignments.length === 0 ? (

                            <div className="manager-empty-state">
                                No assignments have been created yet.
                            </div>

                        ) : (

                            <div className="manager-table-wrap">

                                <table className="manager-applications-table">

                                    <thead>

                                        <tr>
                                            <th>TECHNICIAN</th>
                                            <th>PROPERTY</th>
                                            <th>SPECIALIZATION</th>
                                            <th>STATUS</th>
                                            <th>ACTION</th>
                                        </tr>

                                    </thead>

                                    <tbody>

                                        {assignments.map(item => (

                                            <tr key={item.assignmentId}>

                                                <td>
                                                    {item.technicianName}
                                                </td>

                                                <td>
                                                    {item.propertyName}
                                                </td>

                                                <td>
                                                    {item.specialization}
                                                </td>

                                                <td>

                                                    <span
                                                        className={`manager-assignment-status ${item.status.toLowerCase()}`}
                                                    >
                                                        {item.status}
                                                    </span>

                                                </td>

                                                <td>

                                                    {item.status === "REJECTED" ? (

                                                        <button
                                                            type="button"
                                                            className="manager-view-reason-button"
                                                            onClick={() =>
                                                                handleViewReason(item)
                                                            }
                                                        >
                                                            View Reason
                                                        </button>

                                                    ) : (

                                                        <span className="manager-no-action">
                                                            —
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

                </section>

            </main>

            {/* REJECTION REASON MODAL */}

            {selectedRejectedAssignment && (

                <div
                    className="manager-reason-modal-overlay"
                    onMouseDown={(event) => {

                        if (event.target === event.currentTarget) {
                            handleCloseReason();
                        }

                    }}
                >

                    <div
                        className="manager-reason-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="manager-reason-title"
                    >

                        <div className="manager-reason-modal-header">

                            <div>

                                <p className="manager-eyebrow">
                                    ASSIGNMENT RESPONSE
                                </p>

                                <h2 id="manager-reason-title">
                                    Rejection Details
                                </h2>

                            </div>

                            <button
                                type="button"
                                className="manager-reason-close"
                                onClick={handleCloseReason}
                                aria-label="Close"
                            >
                                ×
                            </button>

                        </div>

                        <div className="manager-reason-details">

                            <div>

                                <span>Property</span>

                                <strong>
                                    {selectedRejectedAssignment.propertyName}
                                </strong>

                            </div>

                            <div>

                                <span>Technician</span>

                                <strong>
                                    {selectedRejectedAssignment.technicianName}
                                </strong>

                            </div>

                            <div>

                                <span>Specialization</span>

                                <strong>
                                    {selectedRejectedAssignment.specialization || "Not specified"}
                                </strong>

                            </div>

                            <div>

                                <span>Status</span>

                                <strong className="manager-rejected-label">
                                    REJECTED
                                </strong>

                            </div>

                        </div>

                        <div className="manager-rejection-reason-box">

                            <h3>Reason provided by technician</h3>

                            <p>
                                {selectedRejectedAssignment.rejectionReason?.trim()
                                    ? selectedRejectedAssignment.rejectionReason
                                    : "No rejection reason was provided."}
                            </p>

                        </div>

                        <div className="manager-reason-modal-footer">

                            <button
                                type="button"
                                onClick={handleCloseReason}
                            >
                                Close
                            </button>

                        </div>

                    </div>

                </div>

            )}

        </div>

    );

}

export default ManagerTechnicians;