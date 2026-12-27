
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import api from "../../lib/api";
import { useManagerList } from "../manager/hooks/useManagerList";

import {
    createMaintenanceTicket,
    getMyMaintenanceTickets
} from "./services/residentMaintenanceService";

import "./ResidentDashboard.css";

async function loadCategories() {
    const response = await api.get("/resident/maintenance-tickets/categories");
    return response.data;
}

function ResidentDashboard() {
    const categoryList = useManagerList(loadCategories, "Could not load maintenance categories.");

    const { user, token, logout } = useAuth();
    const navigate = useNavigate();

    const [activePage, setActivePage] = useState("overview");

    // Property states
    const [properties, setProperties] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Ticket states
    const [tickets, setTickets] = useState([]);
    const [ticketLoading, setTicketLoading] = useState(false);
    const [ticketError, setTicketError] = useState("");

    // Form states
    const [showTicketForm, setShowTicketForm] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");

    const [formData, setFormData] = useState({
        propertyId: "",
        unitId: "",
        title: "",
        category: "",
        description: "",
        priority: "MEDIUM",
        photo: null
    });

    const selectedProperty = properties.find(
        property =>
            String(property.propertyId) === String(formData.propertyId)
            && String(property.unitId) === String(formData.unitId)
    );

    // Load approved properties
    useEffect(() => {

        const fetchProperties = async () => {

            if (!token) {
                setError("Please login again.");
                setLoading(false);
                return;
            }

            try {

                const response = await api.get(
                    "/resident/dashboard/my-properties"
                );

                setProperties(
                    Array.isArray(response.data)
                        ? response.data
                        : []
                );

            } catch (err) {

                setError(
                    err.response?.data?.message ||
                    "Unable to load your properties."
                );

            } finally {

                setLoading(false);
            }
        };

        fetchProperties();

    }, [token]);

    // Load maintenance tickets
    const fetchTickets = async () => {

        setTicketLoading(true);
        setTicketError("");

        try {

            const data = await getMyMaintenanceTickets();

            setTickets(Array.isArray(data) ? data : []);

        } catch (err) {

            setTicketError(
                err.response?.data?.message ||
                "Unable to load maintenance tickets."
            );

        } finally {

            setTicketLoading(false);
        }
    };

    useEffect(() => {

        if (token) {
            const timer = window.setTimeout(fetchTickets, 0);
            return () => window.clearTimeout(timer);
        }

    }, [token]);

    // Status descriptions
    const getStatusDescription = (status) => {

        switch (status) {

            case "OPEN":
                return "Your request has been submitted. Waiting for the manager to assign a technician.";

            case "ASSIGNED":
                return "A technician has been assigned to your maintenance request.";

            case "PENDING_REVIEW":
                return "The technician submitted the repair for manager review.";

            case "IN_PROGRESS":
                return "The assigned technician is currently working on your maintenance issue.";

            case "COMPLETED":
                return "Your maintenance request has been successfully completed.";

            case "CANCELLED":
                return "This maintenance request has been cancelled.";

            default:
                return "Your maintenance request status is being updated.";
        }
    };

    // Status timeline
    const getTimelineSteps = (status) => {

        const steps = [
            {
                key: "OPEN",
                label: "Request Submitted",
                description: "Maintenance request created"
            },
            {
                key: "ASSIGNED",
                label: "Technician Assigned",
                description: "Manager assigned a technician"
            },
            {
                key: "IN_PROGRESS",
                label: "Work In Progress",
                description: "Technician started the work"
            },
            {
                key: "PENDING_REVIEW",
                label: "Manager Review",
                description: "Technician submitted the repair"
            },
            {
                key: "COMPLETED",
                label: "Completed",
                description: "Maintenance work completed"
            }
        ];

        const order = [
            "OPEN",
            "ASSIGNED",
            "IN_PROGRESS",
            "PENDING_REVIEW",
            "COMPLETED"
        ];

        const currentIndex = order.indexOf(status);

        return steps.map((step, index) => ({
            ...step,
            completed:
                status !== "CANCELLED" &&
                currentIndex >= index,
            current:
                status !== "CANCELLED" &&
                currentIndex === index
        }));
    };

    const getStatusLabel = (status) => {

        const labels = {
            OPEN: "OPEN",
            ASSIGNED: "ASSIGNED",
            IN_PROGRESS: "IN PROGRESS",
            PENDING_REVIEW: "PENDING REVIEW",
            COMPLETED: "COMPLETED",
            CANCELLED: "CANCELLED"
        };

        return labels[status] || status || "UNKNOWN";
    };

    // Handle form input changes
    const handleChange = (e) => {

        const { name, value } = e.target;

        setFormData(previous => ({
            ...previous,
            [name]: value
        }));
    };

    // Handle property selection
    const handlePropertyChange = (e) => {

        const selectedId = e.target.value;

        const selected = properties.find(
            property =>
                String(property.propertyId) === selectedId
        );

        setFormData(previous => ({
            ...previous,
            propertyId: selectedId,
            unitId: selected ? String(selected.unitId) : ""
        }));
    };

    // Handle photo selection
    const handlePhotoChange = (e) => {

        const file = e.target.files?.[0];

        if (!file) {
            return;
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/jpg"
        ];

        if (!allowedTypes.includes(file.type)) {

            alert("Please select a JPG or PNG image.");

            e.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {

            alert("Image size must be less than 5MB.");

            e.target.value = "";
            return;
        }

        setFormData(previous => ({
            ...previous,
            photo: file
        }));
    };

    // Submit maintenance ticket
    const handleSubmitTicket = async (e) => {

        e.preventDefault();

        setSuccessMessage("");
        setTicketError("");

        if (!formData.propertyId || !formData.unitId) {

            setTicketError(
                "Please select your approved property."
            );

            return;
        }

        if (!formData.category) {

            setTicketError(
                "Please select an issue category."
            );

            return;
        }

        const data = new FormData();

        data.append("propertyId", formData.propertyId);
        data.append("unitId", formData.unitId);
        data.append("title", formData.title.trim());
        data.append("category", formData.category);
        data.append("description", formData.description.trim());
        data.append("priority", formData.priority);

        if (formData.photo) {
            data.append("photo", formData.photo);
        }

        setSubmitting(true);

        try {

            await createMaintenanceTicket(data);

            setSuccessMessage(
                "Maintenance ticket submitted successfully!"
            );

            setFormData({
                propertyId: "",
                unitId: "",
                title: "",
                category: "",
                description: "",
                priority: "MEDIUM",
                photo: null
            });

            setShowTicketForm(false);

            await fetchTickets();

        } catch (err) {

            setTicketError(
                err.response?.data?.message ||
                "Unable to submit maintenance ticket."
            );

        } finally {

            setSubmitting(false);
        }
    };

    // Logout
    const handleLogout = () => {

        logout();

        navigate("/login", { replace: true });
    };

    const displayName = user?.firstName || "Resident";

    const initials = displayName.charAt(0).toUpperCase();

    return (

        <div className="resident-dashboard">

            {/* SIDEBAR */}

            <aside className="resident-sidebar">

                <div className="resident-brand">

                    <span className="resident-brand-mark">
                        F
                    </span>

                    <div>
                        <strong>FIXORA</strong>
                        <small>HOSTEL MANAGEMENT</small>
                    </div>

                </div>

                <div className="resident-sidebar-label">
                    MAIN MENU
                </div>

                <nav className="resident-navigation">

                    <button
                        type="button"
                        className={`resident-nav-item ${activePage === "overview" ? "active" : ""}`}
                        onClick={() => setActivePage("overview")}
                    >
                        <span>▦</span>
                        Overview
                    </button>

                    <button
                        type="button"
                        className={`resident-nav-item ${activePage === "accommodation" ? "active" : ""}`}
                        onClick={() => setActivePage("accommodation")}
                    >
                        <span>⌂</span>
                        My Accommodation
                    </button>

                    <button
                        type="button"
                        className={`resident-nav-item ${activePage === "maintenance" ? "active" : ""}`}
                        onClick={() => setActivePage("maintenance")}
                    >
                        <span>🔧</span>
                        Maintenance Requests
                    </button>

                    <div className="resident-sidebar-label resident-tools-label">
                        SERVICES
                    </div>

                    <button
                        type="button"
                        className={`resident-nav-item ${activePage === "feedback" ? "active" : ""}`}
                        onClick={() => setActivePage("feedback")}
                    >
                        <span>☆</span>
                        Feedback
                    </button>

                    <button
                        type="button"
                        className={`resident-nav-item ${activePage === "notifications" ? "active" : ""}`}
                        onClick={() => setActivePage("notifications")}
                    >
                        <span>♧</span>
                        Notifications
                    </button>

                </nav>

                <div className="resident-sidebar-bottom">

                    <div className="resident-profile-avatar">
                        {initials}
                    </div>

                    <div className="resident-profile-details">

                        <strong>
                            {displayName}
                        </strong>

                        <small>Resident</small>

                    </div>

                    <button
                        className="resident-logout-button"
                        onClick={handleLogout}
                        title="Logout"
                    >
                        Logout
                    </button>

                </div>

            </aside>

            {/* MAIN CONTENT */}

            <main className="resident-main">

                {/* UPDATED HEADER */}

                <header className="resident-topbar">

                    <div>

                        <span className="resident-breadcrumb">
                            Workspace / {activePage.replace("-", " ")}
                        </span>

                        <h2>
                            {activePage === "overview" && "Resident Dashboard"}
                            {activePage === "accommodation" && "My Accommodation"}
                            {activePage === "maintenance" && "Maintenance Requests"}
                            {activePage === "feedback" && "Feedback"}
                            {activePage === "notifications" && "Notifications"}
                        </h2>

                    </div>

                    <div className="resident-topbar-user">

                        <span className="resident-online-dot"></span>

                        {displayName}

                    </div>

                </header>

                <section className="resident-page-content">

                    {/* OVERVIEW PAGE */}

                    {activePage === "overview" && (

                        <>

                            <div className="resident-welcome-section">

                                <div>

                                    <span className="resident-eyebrow">
                                        YOUR WORKSPACE
                                    </span>

                                    <h1>
                                        Welcome back, {displayName}!
                                    </h1>

                                    <p>
                                        View your accommodation and manage maintenance requests.
                                    </p>

                                </div>

                                <button
                                    className="create-ticket-button"
                                    onClick={() => {
                                        setTicketError("");
                                        setSuccessMessage("");
                                        setShowTicketForm(true);
                                    }}
                                    disabled={properties.length === 0}
                                >
                                    + Create Maintenance Ticket
                                </button>

                            </div>

                            <div className="resident-overview-grid">

                                <div className="resident-overview-card">

                                    <div className="resident-overview-icon">
                                        ⌂
                                    </div>

                                    <span>My Properties</span>

                                    <h2>
                                        {properties.length}
                                    </h2>

                                    <small>
                                        Registered properties
                                    </small>

                                </div>

                                <div className="resident-overview-card">

                                    <div className="resident-overview-icon">
                                        🔧
                                    </div>

                                    <span>Total Requests</span>

                                    <h2>
                                        {tickets.length}
                                    </h2>

                                    <small>
                                        Maintenance tickets
                                    </small>

                                </div>

                                <div className="resident-overview-card">

                                    <div className="resident-overview-icon">
                                        ◷
                                    </div>

                                    <span>Pending Requests</span>

                                    <h2>
                                        {tickets.filter(ticket =>
                                            ["OPEN", "ASSIGNED", "IN_PROGRESS"]
                                                .includes(ticket.ticketStatus)
                                        ).length}
                                    </h2>

                                    <small>
                                        Not yet completed
                                    </small>

                                </div>

                                <div className="resident-overview-card">

                                    <div className="resident-overview-icon">
                                        ✓
                                    </div>

                                    <span>Completed Requests</span>

                                    <h2>
                                        {tickets.filter(ticket =>
                                            ticket.ticketStatus === "COMPLETED"
                                        ).length}
                                    </h2>

                                    <small>
                                        Successfully completed
                                    </small>

                                </div>

                            </div>

                            <div className="resident-dashboard-panel">

                                <h2>Quick Actions</h2>

                                <p>
                                    Choose a section to manage your hostel activities.
                                </p>

                                <div className="resident-quick-actions">

                                    <button
                                        onClick={() => setActivePage("accommodation")}
                                    >
                                        ⌂ My Accommodation
                                    </button>

                                    <button
                                        onClick={() => setActivePage("maintenance")}
                                    >
                                        🔧 Maintenance Requests
                                    </button>

                                    <button
                                        onClick={() => setActivePage("feedback")}
                                    >
                                        ☆ Feedback
                                    </button>

                                    <button
                                        onClick={() => setActivePage("notifications")}
                                    >
                                        ♧ Notifications
                                    </button>

                                </div>

                            </div>

                        </>

                    )}

                    {/* SUCCESS MESSAGE */}

                    {successMessage && (

                        <div className="ticket-success-message">
                            ✓ {successMessage}
                        </div>

                    )}

                    {/* ACCOMMODATION PAGE */}

                    {activePage === "accommodation" && (

                        <div
                            className="resident-accommodation-section"
                            id="accommodation"
                        >

                            <div className="resident-section-header">

                                <div>

                                    <span className="resident-eyebrow">
                                        ACCOMMODATION
                                    </span>

                                    <h2>My Properties</h2>

                                    <p>
                                        View your registered properties and unit details.
                                    </p>

                                </div>

                                <span className="resident-property-count">
                                    {properties.length} Properties
                                </span>

                            </div>

                            {loading && (

                                <div className="resident-message">
                                    Loading your properties...
                                </div>

                            )}

                            {error && (

                                <div className="resident-error">
                                    {error}
                                </div>

                            )}

                            {!loading && !error && properties.length === 0 && (

                                <div className="resident-empty-state">

                                    <div className="resident-empty-icon">
                                        ⌂
                                    </div>

                                    <h3>No Approved Properties</h3>

                                    <p>
                                        You currently have no approved accommodation.
                                    </p>

                                </div>

                            )}

                            {!loading && !error && properties.length > 0 && (

                                <div className="resident-property-grid">

                                    {properties.map((property) => (

                                        <div
                                            className="resident-property-card"
                                            key={property.applicationId}
                                        >

                                            <div className="resident-card-header">

                                                <div className="resident-property-icon">
                                                    ⌂
                                                </div>

                                                <span className="resident-status">
                                                    {property.applicationStatus}
                                                </span>

                                            </div>

                                            <h3>
                                                {property.propertyName}
                                            </h3>

                                            <p className="resident-property-address">
                                                {property.address}
                                            </p>

                                            <p className="resident-property-city">
                                                {property.city}
                                            </p>

                                            <div className="resident-card-divider"></div>

                                            <h4>MY UNIT DETAILS</h4>

                                            <div className="resident-unit-details">

                                                <div>
                                                    <span>Building</span>
                                                    <strong>
                                                        {property.buildingName}
                                                    </strong>
                                                </div>

                                                <div>
                                                    <span>Floor</span>
                                                    <strong>
                                                        {property.floorName}
                                                    </strong>
                                                </div>

                                                <div>
                                                    <span>Unit Number</span>
                                                    <strong>
                                                        {property.unitNumber}
                                                    </strong>
                                                </div>

                                                <div>
                                                    <span>Unit Type</span>
                                                    <strong>
                                                        {property.unitType}
                                                    </strong>
                                                </div>

                                            </div>

                                        </div>

                                    ))}

                                </div>

                            )}

                        </div>

                    )}

                    {/* MAINTENANCE PAGE */}

                    {activePage === "maintenance" && (

                        <div
                            className="resident-maintenance-section"
                            id="maintenance"
                        >

                            <div className="resident-section-header">

                                <div>

                                    <span className="resident-eyebrow">
                                        MAINTENANCE
                                    </span>

                                    <h2>My Maintenance Tickets</h2>

                                    <p>
                                        Track the progress of your maintenance requests.
                                    </p>

                                </div>

                                <div className="resident-maintenance-actions">

                                    <button
                                        className="ticket-refresh-button"
                                        onClick={fetchTickets}
                                        disabled={ticketLoading}
                                    >
                                        {ticketLoading
                                            ? "Refreshing..."
                                            : "↻ Refresh Status"}
                                    </button>

                                    <button
                                        className="create-ticket-button"
                                        onClick={() => {
                                            setTicketError("");
                                            setSuccessMessage("");
                                            setShowTicketForm(true);
                                        }}
                                        disabled={properties.length === 0}
                                    >
                                        + Create Ticket
                                    </button>

                                </div>

                            </div>

                            {ticketLoading && (

                                <div className="resident-message">
                                    Loading maintenance tickets...
                                </div>

                            )}

                            {ticketError && (

                                <div className="resident-error">
                                    {ticketError}
                                </div>

                            )}

                            {!ticketLoading && tickets.length === 0 && (

                                <div className="resident-empty-state">

                                    <div className="resident-empty-icon">
                                        🔧
                                    </div>

                                    <h3>No Maintenance Tickets</h3>

                                    <p>
                                        You have not submitted any maintenance requests yet.
                                    </p>

                                    <button
                                        className="create-ticket-button"
                                        onClick={() => setShowTicketForm(true)}
                                        disabled={properties.length === 0}
                                    >
                                        Create Your First Ticket
                                    </button>

                                </div>

                            )}

                            {!ticketLoading && tickets.length > 0 && (

                                <div className="resident-ticket-list">

                                    {tickets.map(ticket => {

                                        const status = ticket.ticketStatus || "OPEN";

                                        const timeline = getTimelineSteps(status);

                                        return (

                                            <div
                                                className="resident-ticket-card"
                                                key={ticket.id}
                                            >

                                                <div className="resident-ticket-top">

                                                    <div>

                                                        <span className="resident-ticket-id">
                                                            TICKET #{ticket.id}
                                                        </span>

                                                        <h3>
                                                            {ticket.title}
                                                        </h3>

                                                    </div>

                                                    <span
                                                        className={`ticket-status-badge ${status.toLowerCase()}`}
                                                    >
                                                        {getStatusLabel(status)}
                                                    </span>

                                                </div>

                                                <p className="resident-ticket-description">
                                                    {ticket.description}
                                                </p>

                                                <div className="resident-ticket-meta">

                                                    <span>
                                                        Category: {ticket.category}
                                                    </span>

                                                    <span>
                                                        Priority: {ticket.priority}
                                                    </span>

                                                    <span>
                                                        Property: {ticket.propertyName}
                                                    </span>

                                                    <span>
                                                        Unit: {ticket.unitNumber}
                                                    </span>

                                                </div>

                                                {/* STATUS TRACKING */}

                                                <div className="resident-ticket-tracking">

                                                    <h4>
                                                        Current Request Status
                                                    </h4>

                                                    <div className="resident-current-status">

                                                        <span className="resident-status-indicator"></span>

                                                        <strong>
                                                            {getStatusLabel(status)}
                                                        </strong>

                                                    </div>

                                                    <p className="resident-status-description">
                                                        {getStatusDescription(status)}
                                                    </p>

                                                    {(status === "ASSIGNED" ||
                                                        status === "IN_PROGRESS") && (

                                                        <div className="resident-technician-info">

                                                            <span>Assigned Technician</span>

                                                            <strong>
                                                                {ticket.technicianName || "Technician assigned"}
                                                            </strong>

                                                        </div>

                                                    )}

                                                    {status === "OPEN" && (

                                                        <div className="resident-pending-info">
                                                            Your request is waiting for technician assignment.
                                                        </div>

                                                    )}

                                                    {status === "CANCELLED" && (

                                                        <div className="resident-cancelled-info">
                                                            This maintenance request is no longer active.
                                                        </div>

                                                    )}

                                                    {/* PROGRESS TIMELINE */}

                                                    <div className="resident-ticket-timeline">

                                                        {timeline.map((step, index) => (

                                                            <div
                                                                className={`resident-timeline-step
                                                                    ${step.completed ? "completed" : ""}
                                                                    ${step.current ? "current" : ""}`}
                                                                key={step.key}
                                                            >

                                                                <div className="resident-timeline-marker">
                                                                    {step.completed ? "✓" : index + 1}
                                                                </div>

                                                                <div className="resident-timeline-content">

                                                                    <strong>
                                                                        {step.label}
                                                                    </strong>

                                                                    <small>
                                                                        {step.description}
                                                                    </small>

                                                                </div>

                                                            </div>

                                                        ))}

                                                    </div>

                                                </div>

                                                {ticket.photoPath && (

                                                    <p className="resident-ticket-photo">
                                                        📎 Photo uploaded
                                                    </p>

                                                )}

                                                <small className="resident-ticket-date">
                                                    Submitted: {ticket.createdAt
                                                        ? new Date(ticket.createdAt).toLocaleString()
                                                        : "Date unavailable"}
                                                </small>

                                            </div>

                                        );

                                    })}

                                </div>

                            )}

                        </div>

                    )}

                    {/* FEEDBACK PAGE */}

                    {activePage === "feedback" && (

                        <div className="resident-dashboard-panel">

                            <div className="resident-page-heading">

                                <span className="resident-eyebrow">
                                  YOUR EXPERIENCE
                                </span>

                                <h2>Feedback & Ratings</h2>

                                <p>
                                   Share your experience about maintenance services.
                                </p>

                            </div>

                        <div className="resident-feature-empty">

                           <div className="resident-feature-icon">
                            ☆
                           </div>

                           <h3>Maintenance Feedback</h3>

                           <p>
                           You will be able to rate completed maintenance
                           requests and share your experience here.
                           </p>

                           <span className="resident-feature-status">
                           Feedback API Integration Pending
                           </span>

                        </div>

                       </div>

                  )}

                    {/* NOTIFICATIONS PAGE */}

                    {activePage === "notifications" && (

                        <div className="resident-dashboard-panel">

                            <div className="resident-page-heading">

                                <span className="resident-eyebrow">
                                    STAY UPDATED
                                </span>

                                <h2>Notifications</h2>

                                <p>
                                    View updates about your accommodation and maintenance requests.
                                </p>

                            </div>

                            <div className="resident-feature-empty">

                                <div className="resident-feature-icon">
                                    ♧
                                </div>

                                <h3>Notifications Center</h3>

                                <p>
                                    Your notifications will appear here once the resident
                                    notification API is connected.
                                </p>

                                <span className="resident-feature-status">
                                    Notification API integration required
                                </span>

                            </div>

                        </div>

                    )}

                    {/* CREATE MAINTENANCE TICKET MODAL */}

                    {showTicketForm && (

                        <div className="ticket-modal-overlay">

                            <div className="ticket-modal">

                                <div className="ticket-modal-header">

                                    <div>

                                        <span className="resident-eyebrow">
                                            MAINTENANCE SERVICE
                                        </span>

                                        <h2>Create Maintenance Ticket</h2>

                                        <p>
                                            Describe your maintenance issue.
                                        </p>

                                    </div>

                                    <button
                                        type="button"
                                        className="ticket-close-button"
                                        onClick={() => setShowTicketForm(false)}
                                    >
                                        ×
                                    </button>

                                </div>

                                <form onSubmit={handleSubmitTicket}>

                                    <div className="ticket-form-group">

                                        <label>Property / Unit</label>

                                        <select
                                            name="propertyId"
                                            value={formData.propertyId}
                                            onChange={handlePropertyChange}
                                            required
                                        >

                                            <option value="">
                                                Select your property and unit
                                            </option>

                                            {properties.map(property => (

                                                <option
                                                    key={property.applicationId}
                                                    value={property.propertyId}
                                                >
                                                    {property.propertyName}
                                                    {" - "}
                                                    {property.unitNumber}
                                                </option>

                                            ))}

                                        </select>

                                    </div>

                                    {selectedProperty && (

                                        <div className="ticket-selected-property">

                                            <strong>
                                                {selectedProperty.propertyName}
                                            </strong>

                                            <span>
                                                Building: {selectedProperty.buildingName}
                                            </span>

                                            <span>
                                                Floor: {selectedProperty.floorName}
                                            </span>

                                            <span>
                                                Unit: {selectedProperty.unitNumber}
                                            </span>

                                        </div>

                                    )}

                                    <div className="ticket-form-group">

                                        <label>Issue Title</label>

                                        <input
                                            type="text"
                                            name="title"
                                            placeholder="Example: Water leakage in bathroom"
                                            value={formData.title}
                                            onChange={handleChange}
                                            maxLength="150"
                                            required
                                        />

                                    </div>

                                    <div className="ticket-form-row">

                                        <div className="ticket-form-group">

                                            <label>Issue Category</label>
                                            {categoryList.loading && <p role="status">Loading categories…</p>}
                                            {categoryList.error && <p role="alert">{categoryList.error} <button type="button" onClick={categoryList.refresh}>Retry</button></p>}
                                            {!categoryList.loading && !categoryList.error && !categoryList.items.length && <p>No active categories are available.</p>}

                                            <select
                                                name="category"
                                                value={formData.category}
                                                onChange={handleChange}
                                                required
                                            >

                                                <option value="">
                                                    Select category
                                                </option>

                                                {categoryList.items.map(name => <option key={name}>{name}</option>)}

                                            </select>

                                        </div>

                                        <div className="ticket-form-group">

                                            <label>Priority</label>

                                            <select
                                                name="priority"
                                                value={formData.priority}
                                                onChange={handleChange}
                                            >

                                                <option value="LOW">Low</option>
                                                <option value="MEDIUM">Medium</option>
                                                <option value="HIGH">High</option>
                                                <option value="URGENT">Urgent</option>

                                            </select>

                                        </div>

                                    </div>

                                    <div className="ticket-form-group">

                                        <label>Issue Description</label>

                                        <textarea
                                            name="description"
                                            placeholder="Explain the issue in detail..."
                                            value={formData.description}
                                            onChange={handleChange}
                                            rows="5"
                                            required
                                        />

                                    </div>

                                    <div className="ticket-form-group">

                                        <label>Upload Issue Photo (Optional)</label>

                                        <input
                                            type="file"
                                            accept="image/png,image/jpeg,image/jpg"
                                            onChange={handlePhotoChange}
                                        />

                                        <small>
                                            JPG or PNG. Maximum file size: 5MB.
                                        </small>

                                        {formData.photo && (

                                            <span className="ticket-file-name">
                                                Selected: {formData.photo.name}
                                            </span>

                                        )}

                                    </div>

                                    {ticketError && (

                                        <div className="resident-error">
                                            {ticketError}
                                        </div>

                                    )}

                                    <div className="ticket-form-actions">

                                        <button
                                            type="button"
                                            className="ticket-cancel-button"
                                            onClick={() => setShowTicketForm(false)}
                                        >
                                            Cancel
                                        </button>

                                        <button
                                            type="submit"
                                            className="create-ticket-button"
                                            disabled={submitting || categoryList.loading || !!categoryList.error || !categoryList.items.length}
                                        >
                                            {submitting
                                                ? "Submitting..."
                                                : "Submit Ticket"}
                                        </button>

                                    </div>

                                </form>

                            </div>

                        </div>

                    )}

                </section>

            </main>

        </div>

    );

}

export default ResidentDashboard;
