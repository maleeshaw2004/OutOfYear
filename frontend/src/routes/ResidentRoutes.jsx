import { Navigate, Route } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import ResidentLayout, { ResidentAccommodation, ResidentHome } from "../modules/residents/ResidentLayout";
import { ResidentTickets, ResidentTicketForm, ResidentTicketDetail } from "../modules/residents/pages/ResidentTickets";
import { ResidentNotices, ResidentNotifications, ResidentProfile } from "../modules/residents/pages/ResidentAccount";

export default <Route path="/resident" element={<ProtectedRoute allowedRoles={["RESIDENT"]} loginPortal="community"><ResidentLayout /></ProtectedRoute>}>
  <Route index element={<Navigate to="dashboard" replace />} />
  <Route path="dashboard" element={<ResidentHome />} />
  <Route path="accommodation" element={<ResidentAccommodation />} />
  <Route path="tickets" element={<ResidentTickets />} />
  <Route path="tickets/new" element={<ResidentTicketForm />} />
  <Route path="tickets/:id" element={<ResidentTicketDetail />} />
  <Route path="notices" element={<ResidentNotices />} />
  <Route path="notifications" element={<ResidentNotifications />} />
  <Route path="profile" element={<ResidentProfile />} />
</Route>;
