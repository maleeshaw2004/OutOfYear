
import { Routes, Route, Navigate } from "react-router-dom";

import Login from "../pages/Login";
import Dashboard from "../pages/Dashboard";
import ManageUnits from "../pages/ManageUnits";

import ResidentDashboard from "../modules/residents/ResidentDashboard";

import TechnicianTicketHistory from "../modules/technician/TechnicianTicketHistory";

import ManagerRegister from "../modules/property/ManagerRegister";
import ResidentRegister from "../modules/residents/ResidentRegister";

import ProtectedRoute from "./ProtectedRoute";

import TechnicianDashboard from "../modules/technician/TechnicianDashboard";
import ManagerTechnicians from "../pages/ManagerTechnicians";
import TechnicianRegister from "../modules/technician/TechnicianRegister";

import TicketHistory from "../modules/tickets/TicketHistory";

import ManagerMaintenanceTickets
    from "../pages/ManagerMaintenanceTickets";

import TechnicianMaintenanceTickets
    from "../modules/technician/TechnicianMaintenanceTickets";

function AppRoutes() {
    return (
        <Routes>

            {/* Public Routes */}

            <Route
                path="/login"
                element={<Login />}
            />

            <Route
                path="/register/manager"
                element={<ManagerRegister />}
            />

            <Route
                path="/register/resident"
                element={<ResidentRegister />}
            />

            <Route
                path="/register/technician"
                element={<TechnicianRegister />}
            />

            {/* Manager Dashboard */}

            <Route
                path="/dashboard"
                element={
                    <ProtectedRoute allowedRoles={["PROPERTY_MANAGER"]}>
                        <Dashboard />
                    </ProtectedRoute>
                }
            />

            {/* Manager Unit Management */}

            <Route
                path="/manager/units"
                element={
                    <ProtectedRoute allowedRoles={["PROPERTY_MANAGER"]}>
                        <ManageUnits />
                    </ProtectedRoute>
                }
            />

            {/* Manager Technician Management */}

            <Route
                path="/manager/technicians"
                element={
                    <ProtectedRoute allowedRoles={["PROPERTY_MANAGER"]}>
                        <ManagerTechnicians />
                    </ProtectedRoute>
                }
            />

            {/* Manager Maintenance Tickets */}

            <Route
                path="/manager/maintenance-tickets"
                element={
                    <ProtectedRoute allowedRoles={["PROPERTY_MANAGER"]}>
                        <ManagerMaintenanceTickets />
                    </ProtectedRoute>
                }
            />

            {/* Manager Ticket History */}

            <Route
                path="/manager/ticket-history"
                element={
                    <ProtectedRoute allowedRoles={["PROPERTY_MANAGER"]}>
                        <TicketHistory />
                    </ProtectedRoute>
                }
            />

            {/* Resident Dashboard */}

            <Route
                path="/resident/dashboard"
                element={
                    <ProtectedRoute allowedRoles={["RESIDENT"]}>
                        <ResidentDashboard />
                    </ProtectedRoute>
                }
            />

            {/* Technician Dashboard */}

            <Route
                path="/technician/dashboard"
                element={
                    <ProtectedRoute allowedRoles={["TECHNICIAN"]}>
                        <TechnicianDashboard />
                    </ProtectedRoute>
                }
            />

            {/* Technician Maintenance Tickets */}

            <Route
                path="/technician/maintenance-tickets"
                element={
                    <ProtectedRoute allowedRoles={["TECHNICIAN"]}>
                        <TechnicianMaintenanceTickets />
                    </ProtectedRoute>
                }
            />
            {/* Technician Ticket History */}

<Route
    path="/technician/ticket-history"
    element={
        <ProtectedRoute allowedRoles={["TECHNICIAN"]}>
            <TechnicianTicketHistory />
        </ProtectedRoute>
    }
/>

            {/* Default Routes */}

            <Route
                path="/"
                element={<Navigate to="/login" replace />}
            />

            <Route
                path="*"
                element={<Navigate to="/login" replace />}
            />

        </Routes>
    );
}

export default AppRoutes;
