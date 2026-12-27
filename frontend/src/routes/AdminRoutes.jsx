import { Navigate, Route } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import AdminLayout from "../modules/admin/AdminLayout";
import AdminDashboard from "../modules/admin/AdminDashboard";
import { Apartments, ApartmentDetail, ApartmentEditor } from "../modules/admin/AdminApartments";
import { Categories, CategoryEditor } from "../modules/admin/AdminCategories";
import { Notifications, Settings } from "../modules/admin/AdminAccount";

export default (
  <Route path="/admin" element={<ProtectedRoute allowedRoles={["ADMIN"]} loginPortal="admin"><AdminLayout /></ProtectedRoute>}>
    <Route index element={<Navigate to="dashboard" replace />} />
    <Route path="dashboard" element={<AdminDashboard />} />
    <Route path="apartments" element={<Apartments />} />
    <Route path="apartments/new" element={<ApartmentEditor key="new" />} />
    <Route path="apartments/:id" element={<ApartmentDetail />} />
    <Route path="apartments/:id/edit" element={<ApartmentEditor />} />
    <Route path="categories" element={<Categories />} />
    <Route path="categories/new" element={<CategoryEditor key="new" />} />
    <Route path="categories/:id/edit" element={<CategoryEditor />} />
    <Route path="analytics" element={<AdminDashboard key="analytics" analytics />} />
    <Route path="notifications" element={<Notifications />} />
    <Route path="settings" element={<Settings />} />
  </Route>
);
