import { Navigate, Route } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import ResidentLayout, { ResidentAccommodation, ResidentHome } from "../modules/residents/ResidentLayout";
import { ResidentTickets, ResidentTicketForm, ResidentTicketDetail } from "../modules/residents/pages/ResidentTickets";
import { ResidentNotices, ResidentNotifications, ResidentProfile } from "../modules/residents/pages/ResidentAccount";
import ResidentRepairFollowup from "../modules/residents/pages/ResidentRepairFollowup";

export default <Route path="/resident" element={<ProtectedRoute allowedRoles={["RESIDENT"]} loginPortal="community"><ResidentLayout /></ProtectedRoute>}>
  <Route index element={<Navigate to="dashboard" replace />} />
  <Route path="dashboard" element={<ResidentHome />} />
  <Route path="accommodation" element={<ResidentAccommodation />} />
  <Route path="tickets" element={<ResidentTickets />} />
  <Route path="tickets/new" element={<ResidentTicketForm />} />
  <Route path="tickets/:id" element={<ResidentTicketDetail />} />
  <Route path="tickets/:id/feedback" element={<ResidentRepairFollowup />} />
  <Route path="tickets/:id/reassign" element={<ResidentRepairFollowup reassign />} />
  <Route path="notices" element={<ResidentNotices />} />
  <Route path="notifications" element={<ResidentNotifications />} />
  <Route path="profile" element={<ResidentProfile />} />
</Route>;
