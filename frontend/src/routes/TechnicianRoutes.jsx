import { Route } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import TechnicianDashboard from "../modules/technician/TechnicianDashboard";
import TechnicianMaintenanceTickets from "../modules/technician/TechnicianMaintenanceTickets";
import TechnicianRegister from "../modules/technician/TechnicianRegister";

export default <>
  <Route path="/register/technician" element={<TechnicianRegister />} />
  <Route path="/technician/dashboard" element={<ProtectedRoute allowedRoles={["TECHNICIAN"]} loginPortal="community"><TechnicianDashboard /></ProtectedRoute>} />
  <Route path="/technician/maintenance-tickets" element={<ProtectedRoute allowedRoles={["TECHNICIAN"]} loginPortal="community"><TechnicianMaintenanceTickets /></ProtectedRoute>} />
</>;
