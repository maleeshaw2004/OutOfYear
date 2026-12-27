import { useState } from "react";
import { Bell, Building2, CalendarDays, ChartNoAxesColumn, ClipboardCheck, CreditCard, LayoutDashboard, LogOut, Menu, Package, Settings, Shapes, Ticket, UserRoundCog, Users, Wrench, X } from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import logo from "../../assets/brand-mark.png";
import "../manager/styles/ManagerLayout.css";
import "./admin.css";
import "./AdminSidebar.css";

const groups = [
  ["Platform", [
    ["dashboard", "Dashboard", LayoutDashboard],
  ["apartments", "Apartments", Building2],
  ["managers", "Property Managers", UserRoundCog],
  ["residents", "Residents", Users],
  ["technicians", "Technicians", Wrench],
  ]],
  ["Operations", [
  ["tickets", "Maintenance Tickets", Ticket],
  ["reviews", "Job Reviews", ClipboardCheck],
  ["assets", "Assets and Servicing", Package],
  ["notices", "Property Notices", CalendarDays],
  ]],
  ["Administration", [
  ["categories", "Categories", Shapes],
  ["billing", "Subscriptions & Billing", CreditCard],
  ["analytics", "Analytics", ChartNoAxesColumn],
  ["notifications", "Notifications", Bell],
  ["settings", "Settings", Settings],
  ]],
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ") || "Admin";
  const initials = name.split(/\s+/).slice(0, 2).map(part => part[0].toUpperCase()).join("");
  return <div className="fx-manager fx-admin">
    <aside className="fx-sidebar admin-sidebar">
      <div className="admin-mobile-header"><NavLink className="fx-brand" to="/admin/dashboard" onClick={() => setMenuOpen(false)}>
        <img src={logo} alt="" className="fx-logo" />
        <div><strong>Fixora</strong><small>Platform administration</small></div>
      </NavLink>
      <button type="button" className="admin-menu-toggle" onClick={() => setMenuOpen(open => !open)}
        aria-expanded={menuOpen} aria-controls="admin-navigation">{menuOpen ? <X size={21} /> : <Menu size={21} />}
        <span>{menuOpen ? "Close" : "Menu"}</span></button></div>
      <nav id="admin-navigation" aria-label="Admin navigation" className={menuOpen ? "admin-menu-open" : ""}>
        {groups.map(([heading, links]) => <div key={heading} className="fx-nav-group">
          <strong className="fx-nav-heading">{heading}</strong>
          {links.map(([path, label, Icon]) => <NavLink className="fx-nav" key={path} to={"/admin/" + path}
            onClick={() => setMenuOpen(false)}>
            <span className="admin-nav-icon"><Icon size={18} aria-hidden="true" /></span>
            <span className="admin-nav-label">{label}</span>
          </NavLink>)}
        </div>)}
      </nav>
      <div className={"admin-signout" + (menuOpen ? " admin-menu-open" : "")}>
        <div className="admin-sidebar-account">
          <span className="admin-sidebar-avatar" aria-hidden="true">{initials}</span>
          <div><strong>{name}</strong><small>Administrator</small></div>
        </div>
        <button type="button" className="admin-sidebar-logout" onClick={logout} aria-label="Sign out" title="Sign out"><LogOut size={19} aria-hidden="true" /></button>
      </div>
    </aside>
    <div className="fx-shell">
      <Outlet />
      <footer className="admin-footer"><span>© {new Date().getFullYear()} Fixora</span></footer>
    </div>
  </div>;
}
