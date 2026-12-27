import { Routes, Route, Navigate } from "react-router-dom";

import Login from "../modules/auth/pages/Login";

import ResidentDashboard from "../modules/residents/ResidentDashboard";

import ManagerRegister from "../modules/auth/pages/ManagerRegister";
import ResidentRegister from "../modules/residents/ResidentRegister";

import ProtectedRoute from "./ProtectedRoute";
import managerRoutes from "./ManagerRoutes";
import adminRoutes from "./AdminRoutes";
import technicianRoutes from "./TechnicianRoutes";

function AppRoutes() {

    return (

        <Routes>

            <Route
                path="/login"
                element={<Navigate to="/manager/login" replace />}
            />
            <Route path="/admin/login" element={<Login key="admin" portal="admin" />} />
            <Route path="/manager/login" element={<Login key="manager" portal="manager" adminAvailable technicianAvailable />} />
            <Route path="/login/community" element={<Login key="community" portal="community" adminAvailable technicianAvailable />} />

            <Route
                path="/register/manager"
                element={<ManagerRegister />}
            />

            <Route
                path="/register/resident"
                element={<ResidentRegister />}
            />

            {managerRoutes}
            {adminRoutes}
            {technicianRoutes}

            {/* Resident Dashboard */}

            <Route
                path="/resident/dashboard"
                element={
                    <ProtectedRoute allowedRoles={["RESIDENT"]} loginPortal="community">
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
