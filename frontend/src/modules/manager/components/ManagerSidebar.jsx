import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Bell, Boxes, Building2, CalendarDays, ClipboardList, FileChartColumn,
  LayoutDashboard, LogOut, Menu, Settings2, Ticket, UsersRound, Wrench, X,
} from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { useManagerData } from "../context/ManagerContext";
import brandMark from "../../../assets/brand-mark.png";
import "../styles/ManagerSidebar.css";

const sections = [
  { title: "Overview", items: [
    ["Dashboard", "/manager/dashboard", LayoutDashboard],
    ["Tickets", "/manager/tickets", Ticket],
    ["Calendar", "/manager/calendar", CalendarDays],
  ] },
  { title: "People & places", items: [
    ["Residents", "/manager/residents", UsersRound],
    ["Technicians", "/manager/technicians", Wrench],
    ["Buildings", "/manager/buildings", Building2],
    ["Assets", "/manager/assets", Boxes],
  ] },
  { title: "Updates", items: [
    ["Events", "/manager/events", ClipboardList],
    ["Reports", "/manager/reports", FileChartColumn],
    ["Notifications", "/manager/notifications", Bell],
    ["Settings", "/manager/settings", Settings2],
  ] },
];

export default function ManagerSidebar({ unreadCount }) {
  const { user, logout } = useAuth();
  const { data } = useManagerData();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const unread = unreadCount ?? data.notifications.filter(item => !item.read).length;
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Manager";
  const initials = name.split(/\s+/).slice(0, 2).map(part => part[0].toUpperCase()).join("");

  function signOut() {
    logout();
    navigate("/login", { replace: true });
  }

  return <aside className="manager-rail" onKeyDown={event => {
    if (event.key === "Escape" && menuOpen) {
      setMenuOpen(false);
      event.currentTarget.querySelector(".manager-rail-toggle")?.focus();
    }
  }}>
    <div className="manager-rail-header">
      <NavLink className="manager-rail-brand" to="/manager/dashboard" onClick={() => setMenuOpen(false)}>
        <img src={brandMark} alt="" />
        <span><strong>Fixora</strong><small>Manager Panel</small></span>
      </NavLink>
      <button className="manager-rail-toggle" type="button" aria-controls="manager-rail-menu"
        aria-expanded={menuOpen} aria-label={menuOpen ? "Close manager menu" : "Open manager menu"}
        onClick={() => setMenuOpen(open => !open)}>
        {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
      </button>
    </div>
    <div id="manager-rail-menu" className={"manager-rail-menu" + (menuOpen ? " is-open" : "")}>
      <nav className="manager-rail-links" aria-label="Manager navigation">
        {sections.map(section => <div key={section.title} className="manager-rail-section">
          <p>{section.title}</p>
          {section.items.map(([label, to, Icon]) => <NavLink key={to} to={to}
            end={to === "/manager/dashboard"} onClick={() => setMenuOpen(false)}
            className={({ isActive }) => "manager-rail-link" + (isActive ? " is-active" : "")}>
            <Icon size={19} aria-hidden="true" />
            <span>{label}</span>
            {label === "Notifications" && unread > 0 &&
              <span className="manager-rail-count" aria-label={unread + " unread notifications"}>
                {unread > 99 ? "99+" : unread}
              </span>}
          </NavLink>)}
        </div>)}
      </nav>
      <div className="manager-rail-account">
        <span className="manager-rail-avatar" aria-hidden="true">{initials}</span>
        <div className="manager-rail-user"><strong title={name}>{name}</strong><small>Property manager</small></div>
        <button type="button" aria-label="Sign out" title="Sign out" onClick={signOut}>
          <LogOut size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  </aside>;
}
