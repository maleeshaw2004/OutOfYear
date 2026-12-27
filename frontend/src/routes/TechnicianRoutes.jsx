import { Outlet, Route } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import TechnicianDashboard from "../modules/technician/TechnicianDashboard";
import TechnicianMaintenanceTickets from "../modules/technician/TechnicianMaintenanceTickets";
import TechnicianRegister from "../modules/technician/TechnicianRegister";
import { TechnicianLeave, TechnicianNotifications, TechnicianPerformance, TechnicianProfile, TechnicianWorklist } from "../modules/technician/TechnicianWorkspace";

export default <>
  <Route path="/register/technician" element={<TechnicianRegister />} />
  <Route path="/technician/dashboard" element={<ProtectedRoute allowedRoles={["TECHNICIAN"]} loginPortal="community"><TechnicianDashboard /></ProtectedRoute>} />
  <Route element={<ProtectedRoute allowedRoles={["TECHNICIAN"]} loginPortal="community"><Outlet /></ProtectedRoute>}>
    <Route path="/technician/maintenance-tickets" element={<TechnicianWorklist key="worklist" />} />
    <Route path="/technician/maintenance-tickets/:id" element={<TechnicianMaintenanceTickets />} />
    <Route path="/technician/history" element={<TechnicianWorklist key="history" history />} />
    <Route path="/technician/performance" element={<TechnicianPerformance />} />
    <Route path="/technician/profile" element={<TechnicianProfile />} />
    <Route path="/technician/leave" element={<TechnicianLeave />} />
    <Route path="/technician/notifications" element={<TechnicianNotifications />} />
  </Route>
</>;
