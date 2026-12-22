import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useManagerData } from "./ManagerData";
import { Action, Avatar, Badge, Card, DataTable, Field, FilterBar, HelpPanel, Page, Stat } from "./ManagerUI";
import { ArrowLeft, ArrowRight, CalendarDays, ClipboardList, Droplets, Plus, UsersRound, Wrench, Zap } from "lucide-react";

export function ManagerDashboard() {
  const { data } = useManagerData();
  const tickets = data.tickets;
  const counts = ["Open", "In Progress", "Resolved"].map(status => tickets.filter(ticket => ticket.status === status).length);
  const months = Array.from({ length: 6 }, (_, index) => { const date = new Date(); date.setMonth(date.getMonth() - 5 + index); return { key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`, label: date.toLocaleString("en", { month: "short" }) }; });
  const trend = months.map(month => ({ ...month, count: tickets.filter(ticket => ticket.due?.startsWith(month.key)).length }));
  const maxTrend = Math.max(1, ...trend.map(month => month.count));
  return <Page title="Dashboard" subtitle="Overview of maintenance activities">
    <HelpPanel title="Your work at a glance">Choose a ticket to review the problem, assign a technician, or check its due date. The numbers below update as you make changes.</HelpPanel>
    <div className="fx-grid three"><Card><div className="fx-visual-card"><span className="fx-icon-box"><ClipboardList size={30}/></span><div><h2>Review repairs</h2><p>{counts[0]} {counts[0] === 1 ? "request is" : "requests are"} open</p><Action to="/manager/tickets" variant="secondary">Open tickets</Action></div></div></Card><Card><div className="fx-visual-card"><span className="fx-icon-box"><UsersRound size={30}/></span><div><h2>Residents</h2><p>{data.residents.length} people in the directory</p><Action to="/manager/residents" variant="secondary">View residents</Action></div></div></Card><Card><div className="fx-visual-card"><span className="fx-icon-box"><CalendarDays size={30}/></span><div><h2>Plan maintenance</h2><p>See upcoming due dates</p><Action to="/manager/calendar" variant="secondary">Open calendar</Action></div></div></Card></div>
    <Card title="Active Events & Notices" action={<Link className="fx-button" to="/manager/events/new"><Plus size={17}/> New Event</Link>}><div className="fx-event-strip">{data.events.slice(0, 3).map(event => <Link to="/manager/events" className={`fx-event-tile ${event.type.toLowerCase().replace(" ", "-")}`} key={event.id}><strong>{event.type === "Water Cut" ? <Droplets size={18}/> : event.type === "Power Cut" ? <Zap size={18}/> : <Wrench size={18}/>} {event.title}</strong><span>{event.area} · {new Date(event.start).toLocaleDateString()}</span></Link>)}<Link to="/manager/calendar" className="fx-event-tile calendar"><strong><CalendarDays size={18}/> Maintenance Calendar</strong><span>View scheduled work <ArrowRight size={15}/></span></Link></div></Card>
    <div className="fx-stats five"><Stat label="Total Tickets" value={tickets.length} note="All maintenance requests" /><Stat label="Open" value={counts[0]} tone="blue" /><Stat label="In Progress" value={counts[1]} tone="amber" /><Stat label="Resolved" value={counts[2]} /><Stat label="Overdue" value={tickets.filter(t => t.due && new Date(t.due) < new Date() && !["Resolved", "Closed"].includes(t.status)).length} tone="red" /></div>
    <div className="fx-grid three"><Card title="Ticket Status Overview"><div className="fx-donut" style={{ "--progress": `${tickets.length ? counts[2] / tickets.length * 100 : 0}%` }}><span>{tickets.length}<small>Tickets</small></span></div><div className="fx-legend">{["Open", "In Progress", "On Hold", "Resolved", "Closed"].map(status => <div key={status}><Badge>{status}</Badge><strong>{tickets.filter(t => t.status === status).length}</strong></div>)}</div></Card><Card title="Repairs due by month"><div className="fx-chart">{trend.map(month => <div key={month.key}><span title={`${month.count} repairs due`} style={{ height: `${Math.max(4, month.count / maxTrend * 90)}%` }} /><small>{month.label}</small></div>)}</div><p className="fx-muted">Based on the due dates in your ticket list.</p></Card><Card title="Technician Workload">{data.technicians.slice(0, 4).map(tech => { const assigned = tickets.filter(ticket => ticket.assignedTo === tech.name && !["Closed", "Resolved"].includes(ticket.status)).length; return <div className="fx-workload" key={tech.id}><Avatar name={tech.name}/><span>{tech.name}<i style={{ width: `${Math.min(assigned * 25, 100)}%` }} /></span><b>{assigned}</b></div>; })}<Link className="fx-text-link" to="/manager/technicians">View all <ArrowRight size={15}/></Link></Card></div>
    <Card title="Recent Tickets" action={<Link className="fx-text-link" to="/manager/tickets">View all <ArrowRight size={15}/></Link>}><TicketTable tickets={tickets.slice(0, 5)} /></Card>
  </Page>;
}

function TicketTable({ tickets }) {
  return <DataTable columns={[
    { key: "id", label: "ID", render: row => <Link className="fx-text-link" to={`/manager/tickets/${row.id}`}>#{row.id}</Link> },
    { key: "title", label: "Title" }, { key: "location", label: "Location" }, { key: "category", label: "Category" },
    { key: "priority", label: "Priority", render: row => <Badge>{row.priority}</Badge> },
    { key: "status", label: "Status", render: row => <Badge>{row.status}</Badge> },
    { key: "assignedTo", label: "Assigned To", render: row => row.assignedTo || "—" },
    { key: "actions", label: "Actions", render: row => <Link className="fx-text-link" to={`/manager/tickets/${row.id}`}>View <ArrowRight size={15}/></Link> },
  ]} rows={tickets} empty="No tickets match these filters." />;
}

export function TicketsPage() {
  const { data } = useManagerData();
  const [search, setSearch] = useState(""); const [status, setStatus] = useState(""); const [priority, setPriority] = useState(""); const [block, setBlock] = useState(""); const [category, setCategory] = useState("");
  const tickets = data.tickets.filter(t => `${t.id} ${t.title}`.toLowerCase().includes(search.toLowerCase()) && (!status || t.status === status) && (!priority || t.priority === priority) && (!block || t.block === block) && (!category || t.category === category));
  return <Page title="Tickets" subtitle="Manage all maintenance tickets"><FilterBar search={search} onSearch={setSearch} placeholder="Search by ID or title..." filters={[{ label: "Status", value: status, onChange: setStatus, options: ["Open", "In Progress", "On Hold", "Resolved", "Closed"] }, { label: "Priority", value: priority, onChange: setPriority, options: ["Low", "Medium", "High", "Urgent"] }, { label: "Blocks", value: block, onChange: setBlock, options: ["Block A", "Block B", "Block C", "Block D"] }, { label: "Category", value: category, onChange: setCategory, options: ["AC", "Plumbing", "Electrical", "Carpentry", "Internet"] }]} /><Card><TicketTable tickets={tickets} /></Card></Page>;
}

export function TicketDetailPage() {
  const { id } = useParams(); const navigate = useNavigate(); const { data, update } = useManagerData();
  const ticket = data.tickets.find(item => item.id === Number(id));
  if (!ticket) return <Page title="Ticket not found" subtitle="This ticket is unavailable"><Link to="/manager/tickets">Back to tickets</Link></Page>;
  const change = patch => update("tickets", items => items.map(item => item.id === ticket.id ? { ...item, ...patch } : item));
  return <Page title={ticket.title} subtitle={`Tickets › #${ticket.id}`} action={<div className="fx-actions"><Link className="fx-button" to={`/manager/tickets/${id}/assign`}>{ticket.assignedTo ? "Reassign Technician" : "Assign Technician"}</Link><button className="fx-button secondary" onClick={() => change({ status: "Closed" })}>Close</button><button className="fx-button danger" onClick={() => { if (window.confirm("Delete this ticket?")) { update("tickets", items => items.filter(item => item.id !== ticket.id)); navigate("/manager/tickets"); } }}>Delete</button></div>}>
    <div className="fx-inline-badges"><Badge>{ticket.status}</Badge><Badge>{ticket.priority}</Badge><Badge tone="blue">{ticket.category}</Badge></div>
    <div className="fx-grid detail"><Card title="Issue Details"><div className="fx-detail-grid"><Detail label="Ticket ID" value={`#${ticket.id}`} /><Detail label="Reported On" value="Oct 18, 2026 10:30 AM" /><Detail label="Reporter" value={ticket.reporter || "Resident"} /><Detail label="Location" value={ticket.location} /><Detail label="Category" value={ticket.category} /><Detail label="Due date" value={ticket.due || "Not scheduled"} /></div><hr /><h3>Description</h3><p>{ticket.description || "No description provided."}</p></Card><div className="fx-stack"><Card title="Assigned Technician">{ticket.assignedTo ? <div className="fx-person"><Avatar name={ticket.assignedTo} /><div><strong>{ticket.assignedTo}</strong><small>Maintenance technician</small></div></div> : <p className="fx-empty">Not Assigned</p>}</Card><Card title="Time Tracking"><div className="fx-detail-grid"><Detail label="Status" value={ticket.status}/><Detail label="Due" value={ticket.due || "—"}/></div></Card></div></div>
    <Card title="Activity Timeline"><div className="fx-timeline"><p>Ticket created by {ticket.reporter || "resident"}</p>{ticket.assignedTo && <p>Assigned to {ticket.assignedTo}</p>}<p>Current status: {ticket.status}</p></div></Card>
  </Page>;
}

function Detail({ label, value }) { return <div className="fx-detail"><small>{label}</small><strong>{value}</strong></div>; }

export function AssignTicketPage() {
  const { id } = useParams(); const navigate = useNavigate(); const { data, update } = useManagerData();
  const ticket = data.tickets.find(item => item.id === Number(id));
  const [technician, setTechnician] = useState(ticket?.assignedTo || ""); const [priority, setPriority] = useState(ticket?.priority || "Medium"); const [due, setDue] = useState(ticket?.due || ""); const [duration, setDuration] = useState("2 hours"); const [note, setNote] = useState("");
  if (!ticket) return <Page title="Ticket not found" subtitle="This ticket is unavailable" />;
  function save(event) { event.preventDefault(); update("tickets", items => items.map(item => item.id === ticket.id ? { ...item, assignedTo: technician, priority, due, duration, assignmentNote: note, status: "In Progress" } : item)); navigate(`/manager/tickets/${id}`); }
  return <Page title="Assign Technician Work" subtitle="Choose who will handle the job, how urgent it is, and when it is due"><Link className="fx-text-link" to={`/manager/tickets/${id}`}><ArrowLeft size={16}/> Back to ticket</Link><Card><div className="fx-person"><span className="fx-icon-box"><Wrench size={25}/></span><div><h2>{ticket.title}</h2><p>Ticket #{ticket.id} · {ticket.location} · {ticket.category}</p></div><Badge>{ticket.status}</Badge></div></Card><form onSubmit={save} className="fx-grid detail"><Card title="Assignment details"><div className="fx-form-grid"><Field label="Select technician" value={technician} onChange={setTechnician} options={data.technicians.filter(t => t.status !== "On Leave").map(t => t.name)} required /><Field label="Due date" type="date" value={due} onChange={setDue} required /></div><p className="fx-muted">Select the urgency level for this maintenance job.</p><div className="fx-choice-row">{["Low", "Medium", "High", "Urgent"].map(value => <button type="button" key={value} className={`fx-choice ${priority === value ? "selected" : ""}`} onClick={() => setPriority(value)}><Badge>{value}</Badge></button>)}</div><Field label="Estimated duration" value={duration} onChange={setDuration} options={["1 hour", "2 hours", "4 hours", "1 day", "2 days"]} /><div className="fx-form-actions"><Link className="fx-button secondary" to={`/manager/tickets/${id}`}>Cancel</Link><button className="fx-button" type="submit">Assign Work</button></div></Card><div className="fx-stack"><Card title="Priority guide">{["Urgent — Safety risk or critical failure", "High — Major disruption", "Medium — Normal repair", "Low — Minor issue"].map(line => <p className="fx-guide" key={line}>{line}</p>)}</Card><Card title="Assignment note"><Field label="Instructions for technician" type="textarea" value={note} onChange={setNote} placeholder="Access details or work instructions..." /></Card></div></form></Page>;
}


