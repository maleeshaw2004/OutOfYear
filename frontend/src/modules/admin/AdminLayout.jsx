import { Bell, Building2, ChartNoAxesColumn, LayoutDashboard, LogOut, Settings, Shapes } from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import logo from "../../assets/brand-mark.png";
import "../manager/styles/ManagerLayout.css";
import "./admin.css";

const links = [
  ["dashboard", "Dashboard", LayoutDashboard],
  ["apartments", "Apartments", Building2],
  ["categories", "Categories", Shapes],
  ["analytics", "Analytics", ChartNoAxesColumn],
  ["notifications", "Notifications", Bell],
  ["settings", "Settings", Settings],
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  return <div className="fx-manager fx-admin">
    <aside className="fx-sidebar">
      <NavLink className="fx-brand" to="/admin/dashboard">
        <img src={logo} alt="" className="fx-logo" />
        <div><strong>Fixora</strong><small>Admin Panel</small></div>
      </NavLink>
      <nav aria-label="Admin navigation">
        {links.map(([path, label, Icon]) => <NavLink className="fx-nav" key={path} to={"/admin/" + path}>
          <Icon size={20} aria-hidden="true" />{label}
        </NavLink>)}
      </nav>
      <div className="admin-signout">
        <span>{user.firstName} {user.lastName}</span>
        <button type="button" className="fx-button subtle" onClick={logout}><LogOut size={16} /> Sign out</button>
      </div>
    </aside>
    <div className="fx-shell">
      <Outlet />
      <footer className="admin-footer">© {new Date().getFullYear()} Fixora</footer>
    </div>
  </div>;
}
