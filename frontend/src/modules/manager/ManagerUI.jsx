import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { LayoutDashboard, Ticket, UsersRound, Wrench, Building2, Boxes, CalendarDays, ClipboardList, FileChartColumn, Bell, Settings2, LogOut, CircleHelp, ImagePlus, X, SearchX } from "lucide-react";
import { useManagerData } from "./ManagerData";
import brandMark from "../../assets/brand-mark.png";
import "./manager.css";

const nav = [
  { section: "Overview", items: [["Dashboard", "/dashboard", LayoutDashboard], ["Tickets", "/manager/tickets", Ticket], ["Calendar", "/manager/calendar", CalendarDays]] },
  { section: "People & places", items: [["Residents", "/manager/residents", UsersRound], ["Technicians", "/manager/technicians", Wrench], ["Buildings", "/manager/buildings", Building2], ["Assets", "/manager/assets", Boxes]] },
  { section: "Updates", items: [["Events", "/manager/events", ClipboardList], ["Reports", "/manager/reports", FileChartColumn], ["Notifications", "/manager/notifications", Bell], ["Settings", "/manager/settings", Settings2]] },
];

export function ManagerLayout() {
  const { user, logout } = useAuth();
  const { data } = useManagerData();
  const navigate = useNavigate();
  const unread = data.notifications.filter(item => !item.read).length;
  return <div className="fx-manager">
    <aside className="fx-sidebar">
      <NavLink className="fx-brand" to="/dashboard"><img className="fx-logo" src={brandMark} alt="Fixora brand mark"/><span><strong>Fixora</strong><small>Manager Panel</small></span></NavLink>
      <nav aria-label="Manager navigation">{nav.map(group => <div className="fx-nav-group" key={group.section}><span className="fx-nav-heading">{group.section}</span>{group.items.map(([label, to, Icon]) => <NavLink key={to} to={to} end={to === "/dashboard"} className={({ isActive }) => `fx-nav ${isActive ? "active" : ""}`}><Icon size={19} strokeWidth={2} aria-hidden="true"/><span>{label}</span>{label === "Notifications" && unread > 0 && <span className="fx-nav-count" aria-label={`${unread} unread`}>{unread}</span>}</NavLink>)}</div>)}</nav>
      <div className="fx-sidebar-bottom"><span>Signed in as</span><strong>{user?.firstName || "Manager"} {user?.lastName || ""}</strong><button onClick={() => { logout(); navigate("/login"); }}><LogOut size={16}/> Sign out</button></div>
    </aside>
    <div className="fx-shell"><Outlet /><footer className="fx-footer">© 2026 Fixora. All rights reserved.<span>Manager workspace · Frontend demo</span></footer></div>
  </div>;
}

export function Page({ title, subtitle, action, children }) {
  return <><header className="fx-page-header"><div><h1>{title}</h1><p>{subtitle}</p></div>{action}</header><main className="fx-content">{children}</main></>;
}

export function Card({ title, action, children, className = "" }) {
  return <section className={`fx-card ${className}`}>{(title || action) && <div className="fx-card-heading"><h2>{title}</h2>{action}</div>}{children}</section>;
}

export function Action({ to, onClick, children, variant = "primary", icon: Icon, type = "button", disabled = false, className = "" }) {
  const classes = `fx-button ${variant === "primary" ? "" : variant} ${className}`.trim();
  const content = <>{Icon && <Icon size={18} aria-hidden="true" />}{children}</>;
  return to ? <Link className={classes} to={to}>{content}</Link> : <button className={classes} type={type} onClick={onClick} disabled={disabled}>{content}</button>;
}

export function HelpPanel({ title, children, icon: Icon = CircleHelp }) {
  return <aside className="fx-help"><Icon size={23} aria-hidden="true" /><div><strong>{title}</strong><p>{children}</p></div></aside>;
}

export function EmptyState({ title, description, action }) {
  return <div className="fx-empty-state"><SearchX size={32} aria-hidden="true"/><strong>{title}</strong><p>{description}</p>{action}</div>;
}

export function ImageUpload({ value, onChange, label = "Photo", hint = "Add a clear photo so people can recognize this item." }) {
  const [error, setError] = useState("");
  function choose(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setError("Choose a JPG, PNG or WebP image."); return; }
    if (file.size > 900_000) { setError("Use an image smaller than 900 KB for this browser demo."); return; }
    setError("");
    const reader = new FileReader();
    reader.onload = () => onChange(String(reader.result));
    reader.readAsDataURL(file);
  }
  return <div className="fx-upload"><span className="fx-upload-label">{label}</span><p>{hint}</p><div className="fx-upload-body">{value ? <img src={value} alt="Selected upload preview" /> : <div className="fx-upload-placeholder"><ImagePlus size={32} /><span>No photo added</span></div>}<div className="fx-upload-actions"><label className="fx-button secondary" htmlFor={`fx-upload-${label.replace(/\W/g, "-")}`}><ImagePlus size={17}/> {value ? "Change photo" : "Choose photo"}</label><input id={`fx-upload-${label.replace(/\W/g, "-")}`} type="file" accept="image/png,image/jpeg,image/webp" onChange={choose}/>{value && <button className="fx-button secondary" type="button" onClick={() => onChange("")}><X size={17}/> Remove</button>}</div></div>{error && <p className="fx-form-error" role="alert">{error}</p>}</div>;
}

export function Stat({ label, value, note, tone = "green" }) {
  return <div className="fx-stat"><span>{label}</span><strong className={`fx-text-${tone}`}>{value}</strong>{note && <small>{note}</small>}</div>;
}

export function Badge({ children, tone }) {
  const name = tone || ({ "Open": "blue", "In Progress": "amber", "On Hold": "red", "Resolved": "green", "Closed": "gray", "High": "red", "Medium": "amber", "Low": "gray", "Active": "green", "Pending": "amber", "Upcoming": "blue", "Completed": "gray", "Available": "green", "On Work": "amber", "On Leave": "red", "Expired": "red", "Valid": "green" }[children] || "green");
  return <span className={`fx-badge ${name}`}>{children}</span>;
}

export function FilterBar({ search, onSearch, placeholder, filters = [], action }) {
  return <div className="fx-filters"><input aria-label="Search" type="search" placeholder={placeholder || "Search..."} value={search} onChange={event => onSearch(event.target.value)} />{filters.map(filter => <select key={filter.label} aria-label={filter.label} value={filter.value} onChange={event => filter.onChange(event.target.value)}><option value="">All {filter.label}</option>{filter.options.map(option => <option key={option}>{option}</option>)}</select>)}{action}</div>;
}

export function DataTable({ columns, rows, empty = "No items found" }) {
  return <div className="fx-table-wrap"><table className="fx-table"><thead><tr>{columns.map(column => <th key={column.key}>{column.label}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row, index) => <tr key={row.id ?? index}>{columns.map(column => <td key={column.key}>{column.render ? column.render(row) : row[column.key]}</td>)}</tr>) : <tr><td colSpan={columns.length} className="fx-empty">{empty}</td></tr>}</tbody></table></div>;
}

export function Field({ label, value, onChange, type = "text", options, required = false, placeholder, name, pattern }) {
  const id = name || label.toLowerCase().replace(/\W+/g, "-");
  return <label className="fx-field" htmlFor={id}><span>{label}{required ? " *" : ""}</span>{options ? <select id={id} required={required} value={value} onChange={event => onChange(event.target.value)}><option value="">Select {label.toLowerCase()}</option>{options.map(option => <option key={option}>{option}</option>)}</select> : type === "textarea" ? <textarea id={id} value={value} required={required} placeholder={placeholder} onChange={event => onChange(event.target.value)} rows="4" /> : <input id={id} type={type} value={value} required={required} pattern={pattern} placeholder={placeholder} onChange={event => onChange(event.target.value)} />}</label>;
}

export function Avatar({ name }) { return <span className="fx-avatar">{name.split(" ").map(part => part[0]).slice(0, 2).join("")}</span>; }
