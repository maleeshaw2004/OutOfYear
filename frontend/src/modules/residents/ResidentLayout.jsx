import { Link, NavLink, Outlet } from "react-router-dom";
import { Bell, Building2, ClipboardList, Home, LogOut, Megaphone, UserRound } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import brandMark from "../../assets/brand-mark.png";
import { useManagerList } from "../manager/hooks/useManagerList";
import { getMyMaintenanceTickets } from "./services/residentMaintenanceService";
import { getNotices, getProperties } from "./services/residentPortalService";
import { ResidentLoad, ResidentStatus } from "./ResidentShared";
import { localDate } from "./residentDisplay";
import "./ResidentPortal.css";

export default function ResidentLayout() {
  const { logout } = useAuth();
  const links = [["dashboard", "Home", Home], ["tickets", "My tickets", ClipboardList], ["accommodation", "My accommodation", Building2],
    ["notices", "Notices", Megaphone], ["notifications", "Notifications", Bell], ["profile", "Profile", UserRound]];
  return <div className="rp-shell"><aside className="rp-sidebar">
    <Link className="rp-brand" to="dashboard"><img src={brandMark} alt="" /><span>Fixora <small>Resident portal</small></span></Link>
    <nav aria-label="Resident navigation">{links.map(([path, name, Icon]) => <NavLink key={path} to={path}><Icon size={17} aria-hidden="true" />{name}</NavLink>)}</nav>
    <button onClick={logout}><LogOut size={16} aria-hidden="true" /> Sign out</button>
  </aside><main className="rp-main"><Outlet /></main></div>;
}

export function ResidentHome() {
  const { user } = useAuth();
  const properties = useManagerList(getProperties, "Unable to load accommodation.");
  const tickets = useManagerList(getMyMaintenanceTickets, "Unable to load tickets.");
  const notices = useManagerList(getNotices, "Unable to load notices.");
  const property = properties.items[0];
  return <>
    <header className="rp-heading rp-page-heading"><h1>Resident Home</h1><Link to="/resident/profile">{user?.firstName || "My profile"}</Link></header>
    <section className="rp-card rp-welcome">
      <div><h2>Welcome, {user?.firstName || "Resident"}</h2>
      <ResidentLoad source={properties} empty="Your accommodation will appear after approval.">
        <p>{property?.propertyName} · {property?.buildingName} · Room {property?.unitNumber}</p>
        <Link to="/resident/accommodation">View accommodation</Link>
      </ResidentLoad></div>
      <Link className="rp-primary" to="/resident/tickets/new">+ Report an issue</Link>
    </section>
    <ResidentLoad source={tickets} showWhenEmpty>
      <div className="rp-grid rp-stats">{[
        ["Open tickets", tickets.items.filter(ticket => ticket.ticketStatus === "OPEN").length],
        ["In progress", tickets.items.filter(ticket => ["ASSIGNED", "IN_PROGRESS", "PENDING_REVIEW"].includes(ticket.ticketStatus)).length],
        ["Resolved", tickets.items.filter(ticket => ticket.ticketStatus === "COMPLETED").length],
      ].map(([label, value]) => <div className="rp-card" key={label}>{label}<strong>{value}</strong></div>)}</div>
    </ResidentLoad>
    <div className="rp-grid rp-detail-grid">
      <section className="rp-card">
        <div className="rp-heading"><h2>Apartment notices</h2><Link to="/resident/notices">View all</Link></div>
        <ResidentLoad source={notices} empty="No property notices yet."><ul className="rp-surface-list">{notices.items.slice(0, 3).map(notice => <li key={notice.id}>
          <Link to={"/resident/notices#notice-" + notice.id}>{notice.title}</Link>
          <p>{notice.area} · {localDate(notice.startsAt)}</p>
        </li>)}</ul></ResidentLoad>
        <div className="rp-heading"><h2>My recent tickets</h2><Link to="/resident/tickets">View all</Link></div>
        <ResidentLoad source={tickets} empty="No tickets yet."><ul className="rp-list">{tickets.items.slice(0, 4).map(ticket => <li key={ticket.id}>
          <Link to={"/resident/tickets/" + ticket.id}>{ticket.title}</Link><ResidentStatus value={ticket.ticketStatus} />
        </li>)}</ul></ResidentLoad>
      </section>
      <section className="rp-card"><h2>Quick actions</h2>
        <ul className="rp-surface-list">
          <li><Link to="/resident/tickets/new">Create maintenance ticket</Link><p>Report a new problem in your unit</p></li>
          <li><Link to="/resident/tickets">Track my tickets</Link><p>Check status and technician updates</p></li>
          <li><Link to="/resident/notices">View notices</Link><p>Read building announcements</p></li>
        </ul>
      </section>
    </div>
  </>;
}

export function ResidentAccommodation() {
  const properties = useManagerList(getProperties, "Unable to load accommodation.");
  return <><h1>My accommodation</h1><ResidentLoad source={properties} empty="No approved accommodation yet.">
    <div className="rp-grid">{properties.items.map(property => <section key={property.unitId} className="rp-card">
      <h2>{property.propertyName}</h2><p>{property.address}</p><p>{property.buildingName} · Room {property.unitNumber}</p>
    </section>)}</div>
  </ResidentLoad></>;
}
