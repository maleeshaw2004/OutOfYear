
import { useCallback, useEffect, useState } from "react";
import TechnicianSidebar from "./TechnicianSidebar";

import {
    getMyMaintenanceTickets,
    getTechnicianTicketHistory
} from "./services/technicianService";

import "./TechnicianTicketHistory.css";

function TechnicianTicketHistory() {

    const [tickets, setTickets] = useState([]);
    const [selectedTicket, setSelectedTicket] = useState(null);
    const [activities, setActivities] = useState([]);

    const [loading, setLoading] = useState(true);
    const [historyLoading, setHistoryLoading] = useState(false);

    const [error, setError] = useState("");
    const [historyError, setHistoryError] = useState("");

    // Load technician's tickets
    const loadTickets = useCallback(async () => {

        setLoading(true);
        setError("");

        try {

            const data = await getMyMaintenanceTickets();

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

    // Load selected ticket history
    const handleViewHistory = async (ticket) => {

        setSelectedTicket(ticket);
        setActivities([]);
        setHistoryError("");
        setHistoryLoading(true);

        try {

            const data = await getTechnicianTicketHistory(ticket.id);

            setActivities(Array.isArray(data) ? data : []);

        } catch (err) {

            setHistoryError(
                err.response?.data?.message ||
                "Unable to load ticket history."
            );

        } finally {

            setHistoryLoading(false);

        }

    };

    const formatDate = (dateValue) => {

        if (!dateValue) return "Date unavailable";

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return "Date unavailable";
        }

        return date.toLocaleString();

    };

    const getStatusClass = (status) => {

        return status?.toLowerCase().replaceAll("_", "-") || "open";

    };

    return (

        <div className="technician-dashboard">

            <TechnicianSidebar />

            <main className="technician-main">

                <div className="technician-history-page">

                    {/* Header */}

                    <div className="technician-history-header">

                        <div>

                            <span className="technician-history-eyebrow">
                                MAINTENANCE WORKSPACE
                            </span>

                            <h1>Ticket History</h1>

                            <p>
                                View the activity history of your maintenance tickets.
                            </p>

                        </div>

                        <button
                            className="technician-history-refresh"
                            onClick={loadTickets}
                            disabled={loading}
                        >
                            ↻ Refresh
                        </button>

                    </div>

                    {error && (
                        <div className="technician-history-error">
                            {error}
                        </div>
                    )}

                    {/* Ticket List */}

                    {loading ? (

                        <div className="technician-history-message">
                            Loading maintenance tickets...
                        </div>

                    ) : tickets.length === 0 ? (

                        <div className="technician-history-empty">

                            <h2>No Maintenance Tickets</h2>

                            <p>
                                There are no maintenance tickets currently assigned to you.
                            </p>

                        </div>

                    ) : (

                        <div className="technician-history-list">

                            {tickets.map((ticket) => (

                                <article
                                    className="technician-history-card"
                                    key={ticket.id}
                                >

                                    <div className="technician-history-card-info">

                                        <span className="technician-history-number">
                                            TICKET #{ticket.id}
                                        </span>

                                        <h2>{ticket.title}</h2>

                                        <p>
                                            {ticket.description || "No description available."}
                                        </p>

                                        <div className="technician-history-details">

                                            <span>
                                                Property: {ticket.propertyName || "N/A"}
                                            </span>

                                            <span>
                                                Unit: {ticket.unitNumber || "N/A"}
                                            </span>

                                            <span>
                                                Status: {ticket.ticketStatus?.replaceAll("_", " ")}
                                            </span>

                                        </div>

                                    </div>

                                    <div className="technician-history-card-action">

                                        <span className={`technician-history-status ${getStatusClass(ticket.ticketStatus)}`}>
                                            {ticket.ticketStatus?.replaceAll("_", " ")}
                                        </span>

                                        <button
                                            onClick={() => handleViewHistory(ticket)}
                                        >
                                            View History
                                        </button>

                                    </div>

                                </article>

                            ))}

                        </div>

                    )}

                    {/* History Details */}

                    {selectedTicket && (

                        <section className="technician-history-detail">

                            <div className="technician-history-detail-header">

                                <div>

                                    <span className="technician-history-eyebrow">
                                        ACTIVITY TIMELINE
                                    </span>

                                    <h2>
                                        Ticket #{selectedTicket.id}
                                    </h2>

                                    <p>{selectedTicket.title}</p>

                                </div>

                                <button
                                    className="technician-history-close"
                                    onClick={() => {
                                        setSelectedTicket(null);
                                        setActivities([]);
                                        setHistoryError("");
                                    }}
                                >
                                    Close
                                </button>

                            </div>

                            {historyLoading ? (

                                <div className="technician-history-message">
                                    Loading ticket history...
                                </div>

                            ) : historyError ? (

                                <div className="technician-history-error">
                                    {historyError}
                                </div>

                            ) : activities.length === 0 ? (

                                <div className="technician-history-empty">
                                    No activity records found for this ticket.
                                </div>

                            ) : (

                                <div className="technician-history-timeline">

                                    {activities.map((activity) => (

                                        <div
                                            className="technician-history-event"
                                            key={activity.id}
                                        >

                                            <div className="technician-history-dot">
                                                ✓
                                            </div>

                                            <div className="technician-history-event-content">

                                                <h3>
                                                    {activity.description}
                                                </h3>

                                                <p>
                                                    {activity.actorFirstName || "System"}
                                                    {" "}
                                                    {activity.actorLastName || ""}
                                                </p>

                                                <small>
                                                    {formatDate(activity.happenedAt)}
                                                </small>

                                            </div>

                                        </div>

                                    ))}

                                </div>

                            )}

                        </section>

                    )}

                </div>

            </main>

        </div>

    );

}

export default TechnicianTicketHistory;
