import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import ManagerSidebar from "../components/layout/ManagerSidebar";

import {
    getPendingResidentApplications,
    approveResidentApplication,
    rejectResidentApplication
} from "../modules/auth/services/managerService";

import "./Dashboard.css";


function Dashboard() {

    const { user } = useAuth();

    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [processingId, setProcessingId] = useState(null);


    // Load pending applications
    const loadApplications = useCallback(async () => {

        setLoading(true);
        setError("");

        try {

            const data = await getPendingResidentApplications();

            setApplications(Array.isArray(data) ? data : []);

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to load resident applications."
            );

        } finally {

            setLoading(false);

        }

    }, []);


    useEffect(() => {

        loadApplications();

    }, [loadApplications]);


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

        <div className="manager-dashboard">


            {/* SHARED MANAGER SIDEBAR */}

            <ManagerSidebar
                activePage="overview"
                pendingCount={applications.length}
            />


            {/* MAIN CONTENT */}

            <main className="manager-main">


                {/* TOP HEADER */}

                <header className="manager-topbar">

                    <div>

                        <p className="manager-breadcrumb">
                            Workspace / Overview
                        </p>

                        <h1>
                            Manager Dashboard
                        </h1>

                    </div>


                    <div className="manager-topbar-user">

                        <span className="manager-online-dot"></span>

                        {user?.firstName} {user?.lastName}

                    </div>

                </header>



                {/* DASHBOARD CONTENT */}

                <section
                    className="manager-page-content"
                    id="overview"
                >


                    {/* WELCOME */}

                    <div className="manager-welcome">

                        <div>

                            <p className="manager-eyebrow">
                                YOUR WORKSPACE
                            </p>

                            <h2>
                                Welcome back, {user?.firstName}!
                            </h2>

                            <p>
                                Manage your hostel and resident applications.
                            </p>

                        </div>


                        <button
                            className="manager-refresh-button"
                            onClick={loadApplications}
                            disabled={loading}
                        >
                            ↻ {loading ? "Refreshing..." : "Refresh"}
                        </button>

                    </div>



                    {/* SUMMARY CARDS */}

                    <div className="manager-stat-grid">


                        <article className="manager-stat-card">

                            <div className="manager-stat-icon purple">
                                ♧
                            </div>

                            <div>

                                <p>Pending Applications</p>

                                <strong>
                                    {loading ? "—" : applications.length}
                                </strong>

                                <small>
                                    Awaiting your review
                                </small>

                            </div>

                        </article>


                        <article className="manager-stat-card">

                            <div className="manager-stat-icon blue">
                                ✓
                            </div>

                            <div>

                                <p>Approval Actions</p>

                                <strong>—</strong>

                                <small>
                                    Approval history coming soon
                                </small>

                            </div>

                        </article>


                        <article className="manager-stat-card">

                            <div className="manager-stat-icon orange">
                                ⌂
                            </div>

                            <div>

                                <p>Property Management</p>

                                <strong>—</strong>

                                <small>
                                    Property overview coming soon
                                </small>

                            </div>

                        </article>


                    </div>



                    {/* RESIDENT APPLICATIONS */}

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



                        {/* ERROR MESSAGE */}

                        {error && (

                            <div className="manager-alert error">
                                {error}
                            </div>

                        )}



                        {/* SUCCESS MESSAGE */}

                        {notice && (

                            <div className="manager-alert success">
                                {notice}
                            </div>

                        )}



                        {/* LOADING / EMPTY / APPLICATION TABLE */}

                        {loading ? (

                            <div className="manager-empty-state">
                                Loading applications...
                            </div>

                        ) : applications.length === 0 ? (

                            <div className="manager-empty-state">

                                <div className="manager-empty-icon">
                                    ✓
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

                </section>

            </main>

        </div>

    );

}


export default Dashboard;