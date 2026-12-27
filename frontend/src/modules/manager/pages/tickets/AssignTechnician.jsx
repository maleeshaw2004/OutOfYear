import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import api from "../../../../lib/api";
import { useManagerList } from "../../hooks/useManagerList";
import { useTicket } from "../../hooks/useTicket";
import { assignTicket, ticketError } from "../../services/ticketService";
import { Badge, Card, Field, Page } from "../../components/ManagerUI";
import { ArrowLeft, Wrench } from "lucide-react";
import TicketEvidence from "../../../shared/TicketEvidence";
import { useAuth } from "../../../../context/AuthContext";

const durations = { "1 hour": 60, "2 hours": 120, "4 hours": 240, "1 day": 1440, "2 days": 2880 };
const dateInColombo = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Colombo", year: "numeric", month: "2-digit", day: "2-digit",
});
const loadReports = () => api.get("/manager/repair-reassignments").then(response => response.data);

export default function AssignTechnician() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const result = useTicket(id, true);
  if (!result) return <Page title="Assign Technician Work"><p role="status">Loading assignment…</p></Page>;
  if (result.error || !result.ticket.open) return <Page title="Assignment unavailable">
    <p role="alert">{result.error || "This ticket is closed."}</p>
    <Link to={"/manager/tickets/" + id}>Back to ticket</Link>
  </Page>;
  return <>{params.has("unresolved") && <UnresolvedReport id={id} />}
    <AssignmentForm key={id} id={id} ticket={result.ticket} technicians={result.technicians} reassignment={params.has("unresolved")} /></>;
}

function UnresolvedReport({ id }) {
  const reports = useManagerList(loadReports, "Could not load the resident report.");
  const report = reports.items.find(item => String(item.ticketId) === id);
  return <Card title="Unresolved Job Report">
    {reports.loading ? <p role="status">Loading resident report…</p> : reports.error ? <p role="alert">{reports.error}</p>
      : report ? <><p>{report.reason}</p><p>Previous technician: {report.previousTechnician || "—"}</p>
        <TicketEvidence role="manager" ticketId={id} /></>
      : <p>No pending reassignment report for this ticket.</p>}
    <Link to="/manager/review-jobs">Back to Review Jobs</Link>
  </Card>;
}

function AssignmentForm({ id, ticket, technicians, reassignment }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const draftKey = "fixora:assignment:" + user?.id + ":" + id;
  const [draft] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem(draftKey)) || {}; }
    catch { return {}; }
  });
  const [technician, setTechnician] = useState(draft.technician ?? String(ticket.technicianId ?? ""));
  const [priority, setPriority] = useState(draft.priority ?? ticket.priority);
  const [due, setDue] = useState(draft.due ?? ticket.due ?? "");
  const [duration, setDuration] = useState(draft.duration ?? (Object.keys(durations).find(key => durations[key] === ticket.estimatedMinutes) || "2 hours"));
  const [note, setNote] = useState(draft.note ?? ticket.assignmentNote ?? "");
  const [draftStatus, setDraftStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const today = dateInColombo.format(new Date());

  function saveDraft() {
    try {
      sessionStorage.setItem(draftKey, JSON.stringify({ technician, priority, due, duration, note }));
      setDraftStatus("Draft saved in this browser tab.");
    } catch {
      setDraftStatus("Could not save the draft in this browser.");
    }
  }

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await assignTicket(id, {
        technicianId: Number(technician), dueDate: due, priority: priority.toUpperCase(),
        estimatedMinutes: durations[duration], note,
      });
      try { sessionStorage.removeItem(draftKey); } catch { /* Assignment already succeeded. */ }
      navigate("/manager/tickets/" + id);
    } catch (failure) {
      setError(ticketError(failure));
    } finally {
      setBusy(false);
    }
  }

  return <Page title={reassignment ? "Reassign to Another Technician" : "Assign Technician Work"} subtitle="Choose who will handle the job, how urgent it is, and when it is due"><Link className="fx-text-link" to={`/manager/tickets/${id}`}><ArrowLeft size={16}/> Back to ticket</Link><Card><div className="fx-person"><span className="fx-icon-box"><Wrench size={25}/></span><div><h2>{ticket.title}</h2><p>Ticket #{ticket.id} · {ticket.location} · {ticket.category}</p></div><Badge>{ticket.status}</Badge></div></Card><form onSubmit={save} className="fx-grid detail"><Card title="Assignment details">{error && <p role="alert">{error}</p>}{!technicians.length && <p>No available technicians have accepted this property.</p>}<div className="fx-form-grid"><label className="fx-field"><span>Select technician *</span>
    <select value={technician} required onChange={e => setTechnician(e.target.value)}>
      <option value="">Select a technician</option>
      {technicians.map(t => <option key={t.technicianId} value={t.technicianId}>{t.firstName} {t.lastName}</option>)}
    </select>
  </label><label className="fx-field"><span>Due date *</span>
    <input type="date" min={today} value={due} required onChange={e => setDue(e.target.value)} />
  </label></div><p className="fx-muted">Select the urgency level for this maintenance job.</p><div className="fx-choice-row">{["Low", "Medium", "High", "Urgent"].map(value => <button type="button" key={value} className={`fx-choice ${priority === value ? "selected" : ""}`} onClick={() => setPriority(value)}><Badge>{value}</Badge></button>)}</div><Field label="Estimated duration" value={duration} onChange={setDuration} options={["1 hour", "2 hours", "4 hours", "1 day", "2 days"]} /><div className="fx-form-actions"><button className="fx-button secondary" type="button" onClick={saveDraft}>Save draft</button><Link className="fx-button secondary" to={`/manager/tickets/${id}`}>Cancel</Link><button className="fx-button" type="submit" disabled={busy || !technicians.length}>{busy ? "Saving…" : "Assign Work"}</button></div>{draftStatus && <p role="status">{draftStatus}</p>}</Card><div className="fx-stack"><Card title="Priority guide">{["Urgent — Safety risk or critical failure", "High — Major disruption", "Medium — Normal repair", "Low — Minor issue"].map(line => <p className="fx-guide" key={line}>{line}</p>)}</Card><Card title="Assignment note"><label className="fx-field"><span>Instructions for technician</span><textarea maxLength={1000} value={note} onChange={e => setNote(e.target.value)} /></label></Card></div></form></Page>;
}
