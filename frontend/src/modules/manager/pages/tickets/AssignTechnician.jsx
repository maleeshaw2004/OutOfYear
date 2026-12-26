import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTicket } from "../../hooks/useTicket";
import { assignTicket, ticketError } from "../../services/ticketService";
import { Badge, Card, Field, Page } from "../../components/ManagerUI";
import { ArrowLeft, Wrench } from "lucide-react";

const durations = { "1 hour": 60, "2 hours": 120, "4 hours": 240, "1 day": 1440, "2 days": 2880 };
const dateInColombo = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Colombo", year: "numeric", month: "2-digit", day: "2-digit",
});

export default function AssignTechnician() {
  const { id } = useParams();
  const result = useTicket(id, true);
  if (!result) return <Page title="Assign Technician Work"><p role="status">Loading assignment…</p></Page>;
  if (result.error || !result.ticket.open) return <Page title="Assignment unavailable">
    <p role="alert">{result.error || "This ticket is closed."}</p>
    <Link to={"/manager/tickets/" + id}>Back to ticket</Link>
  </Page>;
  return <AssignmentForm key={id} id={id} ticket={result.ticket} technicians={result.technicians} />;
}

function AssignmentForm({ id, ticket, technicians }) {
  const navigate = useNavigate();
  const [technician, setTechnician] = useState(String(ticket.technicianId ?? ""));
  const [priority, setPriority] = useState(ticket.priority);
  const [due, setDue] = useState(ticket.due || "");
  const [duration, setDuration] = useState(Object.keys(durations).find(key => durations[key] === ticket.estimatedMinutes) || "2 hours");
  const [note, setNote] = useState(ticket.assignmentNote || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const today = dateInColombo.format(new Date());

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await assignTicket(id, {
        technicianId: Number(technician), dueDate: due, priority: priority.toUpperCase(),
        estimatedMinutes: durations[duration], note,
      });
      navigate("/manager/tickets/" + id);
    } catch (failure) {
      setError(ticketError(failure));
    } finally {
      setBusy(false);
    }
  }

  return <Page title="Assign Technician Work" subtitle="Choose who will handle the job, how urgent it is, and when it is due"><Link className="fx-text-link" to={`/manager/tickets/${id}`}><ArrowLeft size={16}/> Back to ticket</Link><Card><div className="fx-person"><span className="fx-icon-box"><Wrench size={25}/></span><div><h2>{ticket.title}</h2><p>Ticket #{ticket.id} · {ticket.location} · {ticket.category}</p></div><Badge>{ticket.status}</Badge></div></Card><form onSubmit={save} className="fx-grid detail"><Card title="Assignment details">{error && <p role="alert">{error}</p>}{!technicians.length && <p>No available technicians have accepted this property.</p>}<div className="fx-form-grid"><label className="fx-field"><span>Select technician *</span>
    <select value={technician} required onChange={e => setTechnician(e.target.value)}>
      <option value="">Select a technician</option>
      {technicians.map(t => <option key={t.technicianId} value={t.technicianId}>{t.firstName} {t.lastName}</option>)}
    </select>
  </label><label className="fx-field"><span>Due date *</span>
    <input type="date" min={today} value={due} required onChange={e => setDue(e.target.value)} />
  </label></div><p className="fx-muted">Select the urgency level for this maintenance job.</p><div className="fx-choice-row">{["Low", "Medium", "High", "Urgent"].map(value => <button type="button" key={value} className={`fx-choice ${priority === value ? "selected" : ""}`} onClick={() => setPriority(value)}><Badge>{value}</Badge></button>)}</div><Field label="Estimated duration" value={duration} onChange={setDuration} options={["1 hour", "2 hours", "4 hours", "1 day", "2 days"]} /><div className="fx-form-actions"><Link className="fx-button secondary" to={`/manager/tickets/${id}`}>Cancel</Link><button className="fx-button" type="submit" disabled={busy || !technicians.length}>{busy ? "Saving…" : "Assign Work"}</button></div></Card><div className="fx-stack"><Card title="Priority guide">{["Urgent — Safety risk or critical failure", "High — Major disruption", "Medium — Normal repair", "Low — Minor issue"].map(line => <p className="fx-guide" key={line}>{line}</p>)}</Card><Card title="Assignment note"><label className="fx-field"><span>Instructions for technician</span><textarea maxLength={1000} value={note} onChange={e => setNote(e.target.value)} /></label></Card></div></form></Page>;
}
