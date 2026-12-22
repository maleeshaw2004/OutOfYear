import { useCallback, useEffect, useState } from "react";

import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { LayoutDashboard, DoorOpen, UsersRound, RefreshCw } from "lucide-react";
import brandMark from "../assets/brand-mark.png";

import {
    addManagerUnit,
    getManagerUnits,
    updateManagerUnit,
    deleteManagerUnit,
    holdManagerUnit,
    releaseManagerUnit
} from "../modules/auth/services/managerService";

import "./ManageUnits.css";


function ManageUnits() {

    const { user, logout } = useAuth();

    const navigate = useNavigate();

    const [units, setUnits] = useState([]);

    const [loading, setLoading] = useState(true);

    const [submitting, setSubmitting] = useState(false);

    const [processingId, setProcessingId] = useState(null);

    const [error, setError] = useState("");

    const [notice, setNotice] = useState("");

    const [editingUnitId, setEditingUnitId] = useState(null);


    const [form, setForm] = useState({
        floorId: "",
        unitNumber: "",
        unitType: "STANDARD"
    });


    // ======================================
    // LOAD UNITS
    // ======================================

    const loadUnits = useCallback(async () => {

        setLoading(true);

        setError("");

        try {

            const data = await getManagerUnits();

            setUnits(Array.isArray(data) ? data : []);

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to load units."
            );

        } finally {

            setLoading(false);

        }

    }, []);


    useEffect(() => {

        loadUnits();

    }, [loadUnits]);


    // ======================================
    // LOGOUT
    // ======================================

    const handleLogout = () => {

        logout();

        navigate("/login", { replace: true });

    };


    // ======================================
    // FORM INPUT HANDLING
    // ======================================

    const handleChange = (event) => {

        const { name, value } = event.target;

        setForm((current) => ({
            ...current,
            [name]: value
        }));

    };


    // ======================================
    // RESET FORM
    // ======================================

    const resetForm = () => {

        setForm({
            floorId: "",
            unitNumber: "",
            unitType: "STANDARD"
        });

        setEditingUnitId(null);

    };


    // ======================================
    // ADD / UPDATE UNIT
    // ======================================

    const handleSubmit = async (event) => {

        event.preventDefault();

        setError("");

        setNotice("");

        const floorId = Number(form.floorId);

        if (!Number.isInteger(floorId) || floorId <= 0) {

            setError("Please enter a valid Floor ID.");

            return;

        }

        if (!form.unitNumber.trim()) {

            setError("Please enter a Unit Number.");

            return;

        }

        setSubmitting(true);

        try {

            const unitData = {
                floorId,
                unitNumber: form.unitNumber.trim(),
                unitType: form.unitType.trim()
            };


            if (editingUnitId) {

                const response = await updateManagerUnit(
                    editingUnitId,
                    unitData
                );

                setNotice(
                    response.message || "Unit updated successfully."
                );

            } else {

                const response = await addManagerUnit(unitData);

                setNotice(
                    response.message || "Unit added successfully."
                );

            }

            resetForm();

            await loadUnits();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to save unit."
            );

        } finally {

            setSubmitting(false);

        }

    };


    // ======================================
    // EDIT UNIT
    // ======================================

    const handleEdit = (unit) => {

        setError("");

        setNotice("");

        setEditingUnitId(unit.unitId);

        setForm({
            floorId: String(unit.floorId),
            unitNumber: unit.unitNumber,
            unitType: unit.unitType || ""
        });

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    };


    // ======================================
    // DELETE UNIT
    // ======================================

    const handleDelete = async (unit) => {

        const confirmed = window.confirm(
            `Are you sure you want to delete Unit ${unit.unitNumber}?`
        );

        if (!confirmed) return;

        setProcessingId(unit.unitId);

        setError("");

        setNotice("");

        try {

            const response = await deleteManagerUnit(unit.unitId);

            setNotice(
                response.message || "Unit deleted successfully."
            );

            await loadUnits();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to delete this unit."
            );

        } finally {

            setProcessingId(null);

        }

    };


    // ======================================
    // HOLD UNIT
    // ======================================

    const handleHold = async (unit) => {

        const confirmed = window.confirm(
            `Are you sure you want to hold Unit ${unit.unitNumber}?`
        );

        if (!confirmed) return;

        setProcessingId(unit.unitId);

        setError("");

        setNotice("");

        try {

            const response = await holdManagerUnit(unit.unitId);

            setNotice(
                response.message || "Unit placed on hold successfully."
            );

            await loadUnits();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to hold this unit."
            );

        } finally {

            setProcessingId(null);

        }

    };


    // ======================================
    // RELEASE UNIT
    // ======================================

    const handleRelease = async (unit) => {

        setProcessingId(unit.unitId);

        setError("");

        setNotice("");

        try {

            const response = await releaseManagerUnit(unit.unitId);

            setNotice(
                response.message || "Unit released successfully."
            );

            await loadUnits();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to release this unit."
            );

        } finally {

            setProcessingId(null);

        }

    };


    // ======================================
    // RENDER
    // ======================================

    return (

        <div className="manager-dashboard">


            {/* SIDEBAR */}

            <aside className="manager-sidebar">

                <div className="manager-brand">

                    <img className="manager-brand-mark" src={brandMark} alt="Fixora brand mark" />

                    <div>
                        <strong>FIXORA</strong>
                        <small>HOSTEL MANAGEMENT</small>
                    </div>

                </div>


                <div className="manager-sidebar-label">
                    WORKSPACE
                </div>


                <Link
                    className="manager-nav-item"
                    to="/dashboard"
                >
                    <LayoutDashboard size={18} /> Overview
                </Link>


                <Link
                    className="manager-nav-item active"
                    to="/manager/units"
                >
                    <DoorOpen size={18} /> Manage Units
                </Link>


                <Link
                    className="manager-nav-item"
                    to="/dashboard#applications"
                >
                    <UsersRound size={18} /> Resident Applications
                </Link>


                <div className="manager-sidebar-bottom">

                    <div className="manager-profile-avatar">
                        {(user?.firstName?.[0] || "M").toUpperCase()}
                    </div>

                    <div className="manager-profile-details">

                        <strong>
                            {user?.firstName || "Manager"}
                        </strong>

                        <small>
                            Property Manager
                        </small>

                    </div>

                    <button
                        className="manager-logout-button"
                        onClick={handleLogout}
                    >
                        Logout
                    </button>

                </div>

            </aside>



            {/* MAIN CONTENT */}

            <main className="manager-main">


                <header className="manager-topbar">

                    <div>

                        <p className="manager-breadcrumb">
                            Workspace / Manage Units
                        </p>

                        <h1>
                            Manage Units
                        </h1>

                    </div>

                    <div className="manager-topbar-user">

                        <span className="manager-online-dot"></span>

                        {user?.firstName} {user?.lastName}

                    </div>

                </header>



                <section className="manager-page-content">


                    {/* WELCOME */}

                    <div className="manager-welcome">

                        <div>

                            <p className="manager-eyebrow">
                                PROPERTY MANAGEMENT
                            </p>

                            <h2>
                                Your Units
                            </h2>

                            <p>
                                View and manage units in your assigned properties.
                            </p>

                        </div>

                        <button
                            className="manager-refresh-button"
                            onClick={loadUnits}
                            disabled={loading}
                        >
                            <RefreshCw size={17} /> {loading ? "Refreshing..." : "Refresh"}
                        </button>

                    </div>



                    {/* MESSAGES */}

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



                    {/* ADD / EDIT FORM */}

                    <section className="manager-panel unit-add-panel">

                        <div className="manager-panel-heading">

                            <div>

                                <p className="manager-eyebrow">
                                    {editingUnitId ? "EDIT UNIT" : "NEW UNIT"}
                                </p>

                                <h2>
                                    {editingUnitId ? "Update Unit" : "Add Unit"}
                                </h2>

                                <p>
                                    Enter the floor and unit details below.
                                </p>

                            </div>

                        </div>


                        <form
                            className="unit-add-form"
                            onSubmit={handleSubmit}
                        >

                            <label>

                                Floor ID

                                <input
                                    type="number"
                                    name="floorId"
                                    min="1"
                                    value={form.floorId}
                                    onChange={handleChange}
                                    placeholder="e.g. 1"
                                    required
                                />

                            </label>


                            <label>

                                Unit Number

                                <input
                                    type="text"
                                    name="unitNumber"
                                    value={form.unitNumber}
                                    onChange={handleChange}
                                    placeholder="e.g. 104"
                                    maxLength="50"
                                    required
                                />

                            </label>


                            <label>

                                Unit Type

                                <input
                                    type="text"
                                    name="unitType"
                                    value={form.unitType}
                                    onChange={handleChange}
                                    placeholder="e.g. STANDARD"
                                    maxLength="50"
                                />

                            </label>


                            <div className="unit-form-actions">

                                <button
                                    className="unit-add-button"
                                    type="submit"
                                    disabled={submitting}
                                >
                                    {submitting
                                        ? "Saving..."
                                        : editingUnitId
                                            ? "Update Unit"
                                            : "+ Add Unit"}
                                </button>

                                {editingUnitId && (

                                    <button
                                        className="unit-cancel-button"
                                        type="button"
                                        onClick={resetForm}
                                    >
                                        Cancel
                                    </button>

                                )}

                            </div>

                        </form>


                        <p className="unit-form-hint">
                            Use the Floor ID belonging to one of your assigned properties.
                        </p>

                    </section>



                    {/* UNIT DIRECTORY */}

                    <section className="manager-panel unit-list-panel">

                        <div className="manager-panel-heading">

                            <div>

                                <p className="manager-eyebrow">
                                    UNIT DIRECTORY
                                </p>

                                <h2>
                                    All Units
                                </h2>

                                <p>
                                    Units belonging to properties assigned to your manager account.
                                </p>

                            </div>

                            <span className="unit-count-pill">
                                {units.length} Units
                            </span>

                        </div>



                        {loading ? (

                            <div className="manager-empty-state">
                                Loading units...
                            </div>

                        ) : units.length === 0 ? (

                            <div className="manager-empty-state">

                                <h3>
                                    No units found
                                </h3>

                                <p>
                                    Add your first unit using the form above.
                                </p>

                            </div>

                        ) : (

                            <div className="manager-table-wrap">

                                <table className="manager-applications-table">

                                    <thead>

                                        <tr>
                                            <th>UNIT</th>
                                            <th>PROPERTY</th>
                                            <th>BUILDING</th>
                                            <th>FLOOR</th>
                                            <th>UNIT TYPE</th>
                                            <th>AVAILABILITY</th>
                                            <th>ACTIONS</th>
                                        </tr>

                                    </thead>


                                    <tbody>

                                        {units.map((unit) => {

                                            const isProcessing =
                                                processingId === unit.unitId;

                                            const status =
                                                String(unit.availabilityStatus || "")
                                                    .toUpperCase();

                                            return (

                                                <tr key={unit.unitId}>

                                                    <td>
                                                        <strong>
                                                            {unit.unitNumber}
                                                        </strong>
                                                    </td>

                                                    <td>
                                                        {unit.propertyName}
                                                    </td>

                                                    <td>
                                                        {unit.buildingName}
                                                    </td>

                                                    <td>
                                                        {unit.floorName}
                                                    </td>

                                                    <td>
                                                        {unit.unitType || "—"}
                                                    </td>

                                                    <td>

                                                        <span
                                                            className={`unit-status-badge ${status.toLowerCase()}`}
                                                        >
                                                            {status || "UNKNOWN"}
                                                        </span>

                                                    </td>

                                                    <td>

                                                        <div className="unit-action-buttons">

                                                            <button
                                                                className="unit-edit-button"
                                                                onClick={() => handleEdit(unit)}
                                                                disabled={isProcessing}
                                                            >
                                                                Edit
                                                            </button>


                                                            {status === "AVAILABLE" ? (

                                                                <button
                                                                    className="unit-hold-button"
                                                                    onClick={() => handleHold(unit)}
                                                                    disabled={isProcessing}
                                                                >
                                                                    Hold
                                                                </button>

                                                            ) : status === "ON_HOLD" ? (

                                                                <button
                                                                    className="unit-release-button"
                                                                    onClick={() => handleRelease(unit)}
                                                                    disabled={isProcessing}
                                                                >
                                                                    Release
                                                                </button>

                                                            ) : null}


                                                            <button
                                                                className="unit-delete-button"
                                                                onClick={() => handleDelete(unit)}
                                                                disabled={isProcessing}
                                                            >
                                                                {isProcessing ? "..." : "Delete"}
                                                            </button>

                                                        </div>

                                                    </td>

                                                </tr>

                                            );

                                        })}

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


export default ManageUnits;

