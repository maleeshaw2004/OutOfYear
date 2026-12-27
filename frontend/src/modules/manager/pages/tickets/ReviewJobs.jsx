import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../../../../lib/api";
import { ResidentLoad } from "../../../residents/ResidentShared";
import { localDate } from "../../../residents/residentDisplay";
import { Card, Page } from "../../components/ManagerUI";
import { useManagerList } from "../../hooks/useManagerList";
import { listTickets, ticketError } from "../../services/ticketService";
import LeaveDocument from "../../../shared/LeaveDocument";

const getReassignments = () => api.get("/manager/repair-reassignments").then(response => response.data);
const getLeave = () => api.get("/manager/technician-leave").then(response => response.data);

export default function ReviewJobs() {
  const tickets = useManagerList(listTickets, "Could not load the review queue.");
  const reassignments = useManagerList(getReassignments, "Could not load unresolved repairs.");
  const awaiting = tickets.items.filter(ticket => ticket.ticketStatus === "PENDING_REVIEW");
  return <Page title="Review Jobs" subtitle="Review completed work and follow up on unresolved repairs">
    <Card title="Awaiting manager review"><ResidentLoad source={{ ...tickets, items: awaiting }} empty="No jobs awaiting review.">
      <ul className="rp-surface-list">{awaiting.map(ticket => <li key={ticket.id}>
        <Link to={"/manager/tickets/" + ticket.id}>#{ticket.id} · {ticket.title} →</Link><p>{ticket.location} · {ticket.assignedTo}</p>
      </li>)}</ul>
    </ResidentLoad></Card>
    <Card title="Unresolved job reports"><ResidentLoad source={reassignments} empty="No reassignment requests.">
      <ul className="rp-surface-list">{reassignments.items.map(report => <li key={report.id}>
        <strong>#{report.ticketId} · {report.title}</strong><p className="rp-description">{report.reason}</p>
        <p>Previous technician: {report.previousTechnician || "—"} · {localDate(report.requestedAt, true)}</p>
        <Link to={"/manager/tickets/" + report.ticketId + "/assign?unresolved=true"}>Reassign to another technician →</Link>
      </li>)}</ul>
    </ResidentLoad></Card>
  </Page>;
}

export function ManagerTechnicianLeave() {
  const leave = useManagerList(getLeave, "Could not load leave requests.");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function decide(id, status) {
    setBusy(true); setError("");
    try { await api.patch("/manager/technician-leave/" + id, { status }); await leave.refresh(); }
    catch (failure) { setError(ticketError(failure)); } finally { setBusy(false); }
  }
  return <Page title="Technician Leave" subtitle="Review leave requests for your properties">
    <Card>{error && <p role="alert">{error}</p>}<ResidentLoad source={leave} empty="No leave requests yet.">
      <ul className="rp-list">{leave.items.map(item => <li key={item.id}><div>
        <strong>{item.technician} · {item.property}</strong><p>{item.kind} · {localDate(item.startsOn)} – {localDate(item.endsOn)}</p>
        <p className="rp-description">{item.reason}</p><LeaveDocument role="manager" request={item} /></div>
        {item.status === "PENDING" ? <div className="fx-actions">
          <button className="fx-button" disabled={busy} onClick={() => decide(item.id, "APPROVED")}>Approve</button>
          <button className="fx-button secondary" disabled={busy} onClick={() => decide(item.id, "REJECTED")}>Reject</button>
        </div> : <span>{item.status}</span>}
      </li>)}</ul>
    </ResidentLoad></Card>
  </Page>;
}
