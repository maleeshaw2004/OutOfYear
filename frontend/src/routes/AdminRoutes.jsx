import { Navigate, Route } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import AdminLayout from "../modules/admin/AdminLayout";
import AdminHome from "../modules/admin/AdminHome";
import { Apartments, ApartmentDetail, ApartmentEditor } from "../modules/admin/AdminApartments";
import { Categories, CategoryEditor } from "../modules/admin/AdminCategories";
import { Notifications, Settings } from "../modules/admin/AdminAccount";
import { monitoring } from "../modules/admin/adminMonitoringData";
import { AdminAnalyticsPage, AdminMonitoringPage } from "../modules/admin/AdminDeferredPages";

export default (
  <Route path="/admin" element={<ProtectedRoute allowedRoles={["ADMIN"]} loginPortal="admin"><AdminLayout /></ProtectedRoute>}>
    <Route index element={<Navigate to="dashboard" replace />} />
    <Route path="dashboard" element={<AdminHome />} />
    <Route path="apartments" element={<Apartments />} />
    <Route path="apartments/new" element={<ApartmentEditor key="new" />} />
    <Route path="apartments/:id" element={<ApartmentDetail />} />
    <Route path="apartments/:id/edit" element={<ApartmentEditor />} />
    <Route path="categories" element={<Categories />} />
    <Route path="categories/new" element={<CategoryEditor key="new" />} />
    <Route path="categories/:id/edit" element={<CategoryEditor />} />
    {Object.keys(monitoring).map(section => <Route key={section} path={section + "/:id?"}
      element={<AdminMonitoringPage key={section} section={section} />} />)}
    <Route path="analytics" element={<AdminAnalyticsPage />} />
    <Route path="notifications" element={<Notifications />} />
    <Route path="settings" element={<Settings />} />
    <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
  </Route>
);
