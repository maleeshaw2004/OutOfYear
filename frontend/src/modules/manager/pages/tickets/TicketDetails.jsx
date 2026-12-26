import { Link, useNavigate, useParams } from "react-router-dom";
import { useState } from "react";
import { useTicket } from "../../hooks/useTicket";
import { archiveTicket, closeTicket, ticketError } from "../../services/ticketService";
import { Avatar, Badge, Card, Page } from "../../components/ManagerUI";

export default function TicketDetails() {
  const { id } = useParams();
  return <LoadedDetails key={id} id={id} />;
}

function LoadedDetails({ id }) {
  const result = useTicket(id);
  const navigate = useNavigate();
  const [updated, setUpdated] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!result) return <Page title="Ticket details"><p role="status">Loading ticket…</p></Page>;
  if (result.error) return <Page title="Ticket unavailable"><p role="alert">{result.error}</p><Link to="/manager/tickets">Back to tickets</Link></Page>;
  const ticket = updated || result.ticket;

  async function change(archive) {
    const message = archive ? "Archive this ticket?" : "Close this ticket and cancel the outstanding work?";
    if (!window.confirm(message)) return;
    setBusy(true);
    setError("");
    try {
      if (archive) {
        await archiveTicket(id);
        navigate("/manager/tickets");
      } else {
        setUpdated(await closeTicket(id));
      }
    } catch (failure) {
      setError(ticketError(failure));
    } finally {
      setBusy(false);
    }
  }

  return <Page title={ticket.title} subtitle={`Tickets › #${ticket.id}`} action={<div className="fx-actions">
    {ticket.open && !busy && <Link className="fx-button" to={"/manager/tickets/" + id + "/assign"}>{ticket.assignedTo ? "Reassign Technician" : "Assign Technician"}</Link>}
    {ticket.open && <button className="fx-button secondary" disabled={busy} onClick={() => change(false)}>Close</button>}
    <button className="fx-button danger" disabled={busy} onClick={() => change(true)}>Archive</button>
  </div>}>
    {error && <p role="alert">{error}</p>}
    <div className="fx-inline-badges"><Badge>{ticket.status}</Badge><Badge>{ticket.priority}</Badge><Badge tone="blue">{ticket.category}</Badge></div>
    <div className="fx-grid detail"><Card title="Issue Details"><div className="fx-detail-grid"><Detail label="Ticket ID" value={`#${ticket.id}`} /><Detail label="Reported On" value={ticket.createdAt ? new Date(ticket.createdAt).toLocaleString("en-LK") : "—"} /><Detail label="Reporter" value={ticket.reporter || "Resident"} /><Detail label="Location" value={ticket.location} /><Detail label="Category" value={ticket.category} /><Detail label="Due date" value={ticket.due || "Not scheduled"} /></div><hr /><h3>Description</h3><p>{ticket.description || "No description provided."}</p></Card><div className="fx-stack"><Card title="Assigned Technician">{ticket.assignedTo ? <div className="fx-person"><Avatar name={ticket.assignedTo} /><div><strong>{ticket.assignedTo}</strong><small>Maintenance technician</small></div></div> : <p className="fx-empty">Not Assigned</p>}</Card><Card title="Time Tracking"><div className="fx-detail-grid"><Detail label="Status" value={ticket.status}/><Detail label="Due" value={ticket.due || "—"}/><Detail label="Estimated minutes" value={ticket.estimatedMinutes ?? "—"}/></div></Card></div></div>
    <Card title="Ticket Summary"><div className="fx-timeline"><p>Ticket created by {ticket.reporter || "resident"}</p>{ticket.assignedTo && <p>Assigned to {ticket.assignedTo}</p>}<p>Current status: {ticket.status}</p>{ticket.assignmentNote && <p>Assignment note: {ticket.assignmentNote}</p>}</div></Card>
  </Page>;
}

function Detail({ label, value }) { return <div className="fx-detail"><small>{label}</small><strong>{value}</strong></div>; }
