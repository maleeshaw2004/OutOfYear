import { Navigate, Outlet, Route } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import { ManagerDataProvider } from "../modules/manager/context/ManagerContext";
import { ManagerLayout } from "../modules/manager/layouts/ManagerLayout";
import ManagerDashboard from "../modules/manager/pages/dashboard/ManagerDashboard";
import ManageTickets from "../modules/manager/pages/tickets/ManageTickets";
import TicketDetails from "../modules/manager/pages/tickets/TicketDetails";
import AssignTechnician from "../modules/manager/pages/tickets/AssignTechnician";
import ManageResidents from "../modules/manager/pages/residents/ManageResidents";
import AddResident from "../modules/manager/pages/residents/AddResident";
import ManageTechnicians from "../modules/manager/pages/technicians/ManageTechnicians";
import AddTechnician from "../modules/manager/pages/technicians/AddTechnician";
import ManageBuildings from "../modules/manager/pages/buildings/ManageBuildings";
import ManageAssets from "../modules/manager/pages/assets/ManageAssets";
import AddAsset from "../modules/manager/pages/assets/AddAsset";
import AddBuilding from "../modules/manager/pages/buildings/AddBuilding";
import ManageEvents from "../modules/manager/pages/events/ManageEvents";
import AddEvent from "../modules/manager/pages/events/AddEvent";
import ManagerCalendar from "../modules/manager/pages/calendar/ManagerCalendar";
import ManagerWorklist from "../modules/manager/pages/calendar/ManagerWorklist";
import ManagerNotifications from "../modules/manager/pages/notifications/ManagerNotifications";
import ManagerReports from "../modules/manager/pages/reports/ManagerReports";
import ManagerSettings from "../modules/manager/pages/settings/ManagerSettings";
import ResidentApprovals from "../modules/manager/pages/residents/ResidentApprovals";
import ManageUnits from "../modules/manager/pages/buildings/ManageUnits";

export default (
  <Route element={<ProtectedRoute allowedRoles={["PROPERTY_MANAGER"]}><ManagerDataProvider><Outlet /></ManagerDataProvider></ProtectedRoute>}>
    <Route path="/dashboard" element={<Navigate to="/manager/dashboard" replace />} />
    <Route path="/manager/units" element={<ManageUnits />} />
    <Route path="/manager/residents/approvals" element={<ResidentApprovals />} />
    <Route path="/manager/dashboard" element={<ManagerDashboard />} />
    <Route element={<ManagerLayout />}>
      <Route path="/manager/tickets" element={<ManageTickets />} />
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
