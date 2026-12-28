import { Navigate, Outlet, Route } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import { ManagerLayout } from "../modules/manager/layouts/ManagerLayout";
import ManagerDashboard from "../modules/manager/pages/dashboard/ManagerDashboard";
import ManageTickets from "../modules/manager/pages/tickets/ManageTickets";
import TicketDetails from "../modules/manager/pages/tickets/TicketDetails";
import AssignTechnician from "../modules/manager/pages/tickets/AssignTechnician";
import ReviewJobs, { ManagerTechnicianLeave } from "../modules/manager/pages/tickets/ReviewJobs";
import ManageResidents from "../modules/manager/pages/residents/ManageResidents";
import AddResident from "../modules/manager/pages/residents/AddResident";
import ManageTechnicians from "../modules/manager/pages/technicians/ManageTechnicians";
import AddTechnician from "../modules/manager/pages/technicians/AddTechnician";
import ManageBuildings from "../modules/manager/pages/buildings/ManageBuildings";
import ManageAssets from "../modules/manager/pages/assets/ManageAssets";
import AddAsset from "../modules/manager/pages/assets/AddAsset";
import AssetDetails from "../modules/manager/pages/assets/AssetDetails";
import AssetScanner from "../modules/manager/pages/assets/AssetScanner";
import AddBuilding from "../modules/manager/pages/buildings/AddBuilding";
import ManageEvents from "../modules/manager/pages/events/ManageEvents";
import AddEvent from "../modules/manager/pages/events/AddEvent";
import ManagerCalendar from "../modules/manager/pages/calendar/ManagerCalendar";
import ManagerWorklist from "../modules/manager/pages/calendar/ManagerWorklist";
import ManagerNotifications from "../modules/manager/pages/notifications/ManagerNotifications";
import ManagerReports from "../modules/manager/pages/reports/ManagerReports";
import ManagerSettings from "../modules/manager/pages/settings/ManagerSettings";

export default (
  <Route element={<ProtectedRoute allowedRoles={["PROPERTY_MANAGER"]}><Outlet /></ProtectedRoute>}>
    <Route path="/dashboard" element={<Navigate to="/manager/dashboard" replace />} />
    <Route path="/manager/units" element={<Navigate to="/manager/buildings?view=rooms" replace />} />
    <Route path="/manager/residents/approvals" element={<Navigate to="/manager/residents?view=approvals" replace />} />
    <Route path="/manager/dashboard" element={<ManagerDashboard />} />
    <Route element={<ManagerLayout />}>
      <Route path="/manager/tickets" element={<ManageTickets />} />
      <Route path="/manager/review-jobs" element={<ReviewJobs />} />
      <Route path="/manager/technician-leave" element={<ManagerTechnicianLeave />} />
      <Route path="/manager/tickets/:id" element={<TicketDetails />} />
      <Route path="/manager/tickets/:id/assign" element={<AssignTechnician />} />
      <Route path="/manager/residents" element={<ManageResidents />} />
      <Route path="/manager/residents/new" element={<AddResident />} />
      <Route path="/manager/technicians" element={<ManageTechnicians />} />
      <Route path="/manager/technicians/new" element={<AddTechnician />} />
      <Route path="/manager/buildings" element={<ManageBuildings />} />
      <Route path="/manager/buildings/new" element={<AddBuilding />} />
      <Route path="/manager/assets" element={<ManageAssets />} />
      <Route path="/manager/assets/new" element={<AddAsset />} />
      <Route path="/manager/assets/scan" element={<AssetScanner />} />
      <Route path="/manager/assets/:id" element={<AssetDetails />} />
      <Route path="/manager/events" element={<ManageEvents />} />
      <Route path="/manager/events/new" element={<AddEvent />} />
      <Route path="/manager/calendar" element={<ManagerCalendar />} />
      <Route path="/manager/calendar/worklist" element={<ManagerWorklist />} />
      <Route path="/manager/reports" element={<ManagerReports />} />
      <Route path="/manager/notifications" element={<ManagerNotifications />} />
      <Route path="/manager/settings" element={<ManagerSettings />} />
    </Route>
  </Route>
);
