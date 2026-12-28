import { Link, useNavigate, useParams } from "react-router-dom";
import { useCallback, useState } from "react";
import { useManagerList } from "../../hooks/useManagerList";
import { useTicket } from "../../hooks/useTicket";
import { archiveTicket, closeTicket, decideTicketReview, getTicket, listTicketActivity, listTicketReviews, ticketError } from "../../services/ticketService";
import { Avatar, Badge, Card, Page } from "../../components/ManagerUI";
import TicketEvidence from "../../../shared/TicketEvidence";
import TicketParts from "../../../shared/TicketParts";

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
    <button className="fx-button danger" disabled={busy || ticket.ticketStatus === "PENDING_REVIEW"} onClick={() => change(true)}>Archive</button>
  </div>}>
    {error && <p role="alert">{error}</p>}
    <div className="fx-inline-badges"><Badge>{ticket.status}</Badge><Badge>{ticket.priority}</Badge><Badge tone="blue">{ticket.category}</Badge></div>
    <div className="fx-grid detail"><Card title="Issue Details"><div className="fx-detail-grid"><Detail label="Ticket ID" value={`#${ticket.id}`} /><Detail label="Reported On" value={ticket.createdAt ? new Date(ticket.createdAt).toLocaleString("en-LK") : "—"} /><Detail label="Reporter" value={ticket.reporter || "Resident"} /><Detail label="Location" value={ticket.location} /><Detail label="Category" value={ticket.category} /><Detail label="Due date" value={ticket.due || "Not scheduled"} /></div><hr /><h3>Description</h3><p>{ticket.description || "No description provided."}</p></Card><div className="fx-stack"><Card title="Assigned Technician">{ticket.assignedTo ? <div className="fx-person"><Avatar name={ticket.assignedTo} /><div><strong>{ticket.assignedTo}</strong><small>Maintenance technician</small></div></div> : <p className="fx-empty">Not Assigned</p>}</Card><Card title="Time Tracking"><div className="fx-detail-grid"><Detail label="Status" value={ticket.status}/><Detail label="Due" value={ticket.due || "—"}/><Detail label="Estimated minutes" value={ticket.estimatedMinutes ?? "—"}/></div></Card></div></div>
    {ticket.assignmentNote && <Card title="Assignment note"><p>{ticket.assignmentNote}</p></Card>}
    {["PENDING_REVIEW", "COMPLETED", "IN_PROGRESS"].includes(ticket.ticketStatus) &&
      <TicketReview key={ticket.ticketStatus} id={id} onDecision={setUpdated} />}
    <Card><TicketEvidence role="manager" ticketId={id} /></Card>
    <Card><TicketParts role="manager" ticketId={id} /></Card>
    <TicketActivity key={ticket.ticketStatus} id={id} />
  </Page>;
}

function TicketReview({ id, onDecision }) {
  const load = useCallback(() => listTicketReviews(id), [id]);
  const { items, loading, error, refresh } = useManagerList(load, "Could not load repair reviews.");
  const [notes, setNotes] = useState("");
  const [checks, setChecks] = useState({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const latest = items[0];
  const reviewChecks = ["Work notes are clear", "Reviewed the available evidence", "Repair outcome verified"];

  async function decide(decision) {
    setFailure("");
    if (decision === "RETURNED" && !notes.trim()) {
      setFailure("Add notes explaining what the technician should change.");
      return;
    }
    setBusy(true);
    try {
      await decideTicketReview(id, latest.id, { decision, notes });
      onDecision(await getTicket(id));
      await refresh();
    } catch (error) {
      setFailure(ticketError(error));
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <Card title="Repair review"><p role="status">Loading review…</p></Card>;
  if (error) return <Card title="Repair review"><p role="alert">{error} <button onClick={refresh}>Retry</button></p></Card>;
  if (!latest) return null;
  return <Card title="Repair review">
    <p>{latest.workNotes}</p>
    {latest.decision ? <p>{latest.decision === "APPROVED" ? "Approved" : "Returned"}{latest.managerNotes && " · " + latest.managerNotes}</p>
      : <><fieldset><legend>Review checklist</legend>
        {reviewChecks.map(check => <label key={check} className="fx-block"><input type="checkbox" checked={Boolean(checks[check])}
          onChange={event => setChecks({ ...checks, [check]: event.target.checked })} /> {check}</label>)}
      </fieldset><label className="fx-field">Manager notes
        <textarea maxLength={2000} value={notes} onChange={event => setNotes(event.target.value)} />
      </label>
      {failure && <p role="alert">{failure}</p>}
      <div className="fx-actions">
        <button className="fx-button" disabled={busy || !reviewChecks.every(check => checks[check])} onClick={() => decide("APPROVED")}>Approve repair</button>
        <button className="fx-button secondary" disabled={busy} onClick={() => decide("RETURNED")}>Return for changes</button>
      </div></>}
  </Card>;
}

function TicketActivity({ id }) {
  const load = useCallback(() => listTicketActivity(id), [id]);
  const { items, loading, error, refresh } = useManagerList(load, "Could not load ticket activity.");
  return <Card title="Activity timeline">
    {loading ? <p role="status">Loading activity…</p>
      : error ? <p role="alert">{error} <button type="button" onClick={refresh}>Retry</button></p>
      : <div className="fx-timeline">{items.map(entry => <p key={entry.id}>
        <strong>{entry.actor}</strong> · {entry.description}
        <small className="fx-block">{new Date(entry.happenedAt).toLocaleString("en-LK", { timeZone: "Asia/Colombo" })}</small>
      </p>)}</div>}
  </Card>;
}

function Detail({ label, value }) { return <div className="fx-detail"><small>{label}</small><strong>{value}</strong></div>; }
