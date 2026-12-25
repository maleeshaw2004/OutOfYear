import { Link, useNavigate, useParams } from "react-router-dom";
import { useManagerData } from "../../context/ManagerContext";
import { Avatar, Badge, Card, Page } from "../../components/ManagerUI";

export default function TicketDetails() {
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
