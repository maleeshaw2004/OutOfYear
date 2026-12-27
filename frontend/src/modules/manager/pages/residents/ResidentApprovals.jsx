import { useState } from "react";
import { useManagerList } from "../../hooks/useManagerList";
import { Check } from "lucide-react";

import {
    getPendingResidentApplications,
    approveResidentApplication,
    rejectResidentApplication
} from "../../services/residentService";

import "../../styles/ResidentApprovals.css";

function ResidentApprovals() {

    const { items: applications, loading, error, setError, refresh: loadApplications } =
        useManagerList(getPendingResidentApplications, "Unable to load resident applications.");

    const [notice, setNotice] = useState("");

    const [processingId, setProcessingId] = useState(null);

    // Approve / Reject

    const handleApplicationAction = async (applicationId, action) => {

        const actionLabel = action === "approve" ? "approve" : "reject";

        if (!window.confirm(
            `Are you sure you want to ${actionLabel} this application?`
        )) {

            return;

        }

        setProcessingId(applicationId);

        setError("");

        setNotice("");

        try {

            const response =
                action === "approve"
                    ? await approveResidentApplication(applicationId)
                    : await rejectResidentApplication(applicationId);

            setNotice(
                response.message ||
                `Application ${actionLabel}d successfully.`
            );

            await loadApplications();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                `Unable to ${actionLabel} this application.`
            );

        } finally {

            setProcessingId(null);

        }

    };

    return (
        <>
            <button className="fx-button secondary" onClick={loadApplications} disabled={loading}>Refresh applications</button>
            <section
                        className="manager-panel"
                        id="applications"
                    >

                        <div className="manager-panel-heading">

                            <div>

                                <p className="manager-eyebrow">
                                    RESIDENT MANAGEMENT
                                </p>

                                <h2>
                                    Pending Resident Applications
                                </h2>

                                <p>
                                    Review registration requests submitted
                                    to your properties.
                                </p>

                            </div>

                            <span className="manager-pending-pill">

                                {applications.length} Pending

                            </span>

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

                        {/* Loading */}

                        {loading ? (

                            <div className="manager-empty-state">
                                Loading applications...
                            </div>

                        ) : applications.length === 0 ? (

                            <div className="manager-empty-state">

                                <div className="manager-empty-icon">
                                    <Check size={22} />
                                </div>

                                <h3>
                                    No pending applications
                                </h3>

                                <p>
                                    New resident registration requests
                                    will appear here.
                                </p>

                            </div>

                        ) : (

                            /* Application Table */

                            <div className="manager-table-wrap">

                                <table className="manager-applications-table">

                                    <thead>

                                        <tr>

                                            <th>RESIDENT</th>

                                            <th>CONTACT</th>

                                            <th>PROPERTY</th>

                                            <th>UNIT</th>

                                            <th>STATUS</th>

                                            <th>ACTIONS</th>

                                        </tr>

                                    </thead>

                                    <tbody>

                                        {applications.map((application) => (

                                            <tr key={application.applicationId}>

                                                <td>

                                                    <div className="manager-resident-name">

                                                        <span className="manager-resident-avatar">

                                                            {(application.firstName?.[0] || "R").toUpperCase()}

                                                        </span>

                                                        <div>

                                                            <strong>
                                                                {application.firstName} {application.lastName}
                                                            </strong>

                                                            <small>
                                                                @{application.username}
                                                            </small>

                                                        </div>

                                                    </div>

                                                </td>

                                                <td>

                                                    <span>
                                                        {application.email}
                                                    </span>

                                                    <small className="manager-table-subtext">
                                                        {application.phone || "No phone provided"}
                                                    </small>

                                                </td>

                                                <td>
                                                    {application.propertyName}
                                                </td>

                                                <td>
                                                    {application.unitNumber}
                                                </td>

                                                <td>

                                                    <span className="manager-status-badge">
                                                        PENDING
                                                    </span>

                                                </td>

                                                <td>

                                                    <div className="manager-action-buttons">

                                                        <button
                                                            className="manager-approve-button"
                                                            disabled={
                                                                processingId === application.applicationId
                                                            }
                                                            onClick={() =>
                                                                handleApplicationAction(
                                                                    application.applicationId,
                                                                    "approve"
                                                                )
                                                            }
                                                        >
                                                            Approve
                                                        </button>

                                                        <button
                                                            className="manager-reject-button"
                                                            disabled={
                                                                processingId === application.applicationId
                                                            }
                                                            onClick={() =>
                                                                handleApplicationAction(
                                                                    application.applicationId,
                                                                    "reject"
                                                                )
                                                            }
                                                        >
                                                            Reject
                                                        </button>

                                                    </div>

                                                </td>

                                            </tr>

                                        ))}

                                    </tbody>

                                </table>

                            </div>

                        )}

                    </section>
        </>
    );
}

export default ResidentApprovals;
