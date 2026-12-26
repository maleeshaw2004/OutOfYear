import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import { DoorOpen, LayoutDashboard, Ticket, UsersRound, Wrench, Building2, Boxes, CalendarDays, ClipboardList, FileChartColumn, Bell, Settings2, LogOut } from "lucide-react";
import { useManagerData } from "../context/ManagerContext";
import brandMark from "../../../assets/brand-mark.png";

const nav = [
  { section: "Overview", items: [["Dashboard", "/manager/dashboard", LayoutDashboard], ["Tickets", "/manager/tickets", Ticket], ["Calendar", "/manager/calendar", CalendarDays]] },
  { section: "People & places", items: [["Residents", "/manager/residents", UsersRound], ["Technicians", "/manager/technicians", Wrench], ["Approvals", "/manager/residents/approvals", ClipboardList], ["Units", "/manager/units", DoorOpen], ["Buildings", "/manager/buildings", Building2], ["Assets", "/manager/assets", Boxes]] },
  { section: "Updates", items: [["Events", "/manager/events", ClipboardList], ["Reports", "/manager/reports", FileChartColumn], ["Notifications", "/manager/notifications", Bell], ["Settings", "/manager/settings", Settings2]] },
];

export default function ManagerSidebar({ unreadCount }) {
  const { user, logout } = useAuth();
  const { data } = useManagerData();
  const navigate = useNavigate();
  const unread = unreadCount ?? data.notifications.filter(item => !item.read).length;
  return (
    <aside className="fx-sidebar">
      <NavLink className="fx-brand" to="/manager/dashboard"><img className="fx-logo" src={brandMark} alt="Fixora brand mark"/><span><strong>Fixora</strong><small>Manager Panel</small></span></NavLink>
      <nav aria-label="Manager navigation">{nav.map(group => <div className="fx-nav-group" key={group.section}><span className="fx-nav-heading">{group.section}</span>{group.items.map(([label, to, Icon]) => <NavLink key={to} to={to} end={to === "/manager/dashboard"} className={({ isActive }) => `fx-nav ${isActive ? "active" : ""}`}><Icon size={19} strokeWidth={2} aria-hidden="true"/><span>{label}</span>{label === "Notifications" && unread > 0 && <span className="fx-nav-count" aria-label={`${unread} unread`}>{unread}</span>}</NavLink>)}</div>)}</nav>
      <div className="fx-sidebar-bottom"><span>Signed in as</span><strong>{user?.firstName || "Manager"} {user?.lastName || ""}</strong><button onClick={() => { logout(); navigate("/login"); }}><LogOut size={16}/> Sign out</button></div>
    </aside>
  );
}
