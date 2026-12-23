import { Routes, Route, Navigate } from "react-router-dom";

import Login from "../pages/Login";
import ManageUnits from "../pages/ManageUnits";

import ResidentDashboard from "../modules/residents/ResidentDashboard";

import ManagerRegister from "../modules/property/ManagerRegister";
import ResidentRegister from "../modules/residents/ResidentRegister";

import ProtectedRoute from "./ProtectedRoute";
import { ManagerLayout } from "../modules/manager/ManagerUI";
import { ManagerDataProvider } from "../modules/manager/ManagerData";
import { ManagerDashboard, TicketsPage, TicketDetailPage, AssignTicketPage } from "../modules/manager/TicketPages";
import { ResidentsPage, AddResidentPage, TechniciansPage, AddTechnicianPage } from "../modules/manager/PeoplePages";
import { AddBlockPage, EventsPage, AddEventPage } from "../modules/manager/OperationsPages";
import { BuildingsPage, AssetsPage, AddAssetPage } from "../modules/manager/BetterOperations";
import { CalendarPage, NotificationsPage } from "../modules/manager/WorkspacePages";
import { ReportsPage, SettingsPage } from "../modules/manager/BetterWorkspace";


function AppRoutes() {

    return (

        <Routes>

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

            <Route element={<ProtectedRoute allowedRoles={["PROPERTY_MANAGER"]}><ManagerDataProvider><ManagerLayout /></ManagerDataProvider></ProtectedRoute>}>
                <Route path="/dashboard" element={<ManagerDashboard />} />
                <Route path="/manager/tickets" element={<TicketsPage />} />
                <Route path="/manager/tickets/:id" element={<TicketDetailPage />} />
                <Route path="/manager/tickets/:id/assign" element={<AssignTicketPage />} />
                <Route path="/manager/residents" element={<ResidentsPage />} />
                <Route path="/manager/residents/new" element={<AddResidentPage />} />
                <Route path="/manager/technicians" element={<TechniciansPage />} />
                <Route path="/manager/technicians/new" element={<AddTechnicianPage />} />
                <Route path="/manager/buildings" element={<BuildingsPage />} />
                <Route path="/manager/buildings/new" element={<AddBlockPage />} />
                <Route path="/manager/assets" element={<AssetsPage />} />
                <Route path="/manager/assets/new" element={<AddAssetPage />} />
                <Route path="/manager/events" element={<EventsPage />} />
                <Route path="/manager/events/new" element={<AddEventPage />} />
                <Route path="/manager/calendar" element={<CalendarPage />} />
                <Route path="/manager/reports" element={<ReportsPage />} />
                <Route path="/manager/notifications" element={<NotificationsPage />} />
                <Route path="/manager/settings" element={<SettingsPage />} />
            </Route>

            {/* Existing unit management remains available. */}


            {/* Manager Unit Management */}

            <Route
                path="/manager/units"
                element={
                    <ProtectedRoute allowedRoles={["PROPERTY_MANAGER"]}>
                        <ManageUnits />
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
