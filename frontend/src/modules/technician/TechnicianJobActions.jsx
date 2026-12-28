import { useCallback, useState } from "react";
import api from "../../lib/api";
import { useManagerList } from "../manager/hooks/useManagerList";
import { localDate } from "../residents/residentDisplay";
import TicketEvidence from "../shared/TicketEvidence";
import TicketParts from "../shared/TicketParts";

const reasons = ["Parts shortage", "Access unavailable", "Approval pending", "External supplier", "Tools unavailable", "Safety issue", "Other reason"];

export default function TechnicianJobActions({ ticket, refresh }) {
  const base = "/technician/maintenance-tickets/" + ticket.id;
  const held = ticket.ticketStatus === "ON_HOLD";
  const loadHold = useCallback(() => held ? api.get(base + "/hold").then(response => [response.data]) : Promise.resolve([]), [base, held]);
  const loadComments = useCallback(() => api.get(base + "/comments").then(response => response.data), [base]);
  const hold = useManagerList(loadHold, "Could not load the hold reason.");
  const comments = useManagerList(loadComments, "Could not load the conversation.");
  const [show, setShow] = useState(false);
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(action, done) {
    setBusy(true); setError("");
    try { await action(); await done(); }
    catch (failure) { setError(failure.response?.data?.message || "Could not save this update."); }
    finally { setBusy(false); }
  }

  return <div className="tech-job-actions">
    {["ASSIGNED","IN_PROGRESS"].includes(ticket.ticketStatus) && <button type="button" className="technician-ticket-start" onClick={() => setShow(!show)}>{show ? "Cancel hold" : "Put on hold"}</button>}
    {show && !held && <form onSubmit={e => {
      e.preventDefault();
      save(() => api.put(base + "/hold", { reason, notes }), async () => { setShow(false); await refresh(); });
    }}>
      <fieldset className="tech-hold" disabled={busy}><legend>Hold reason</legend>
        {reasons.map(value => <label key={value}><input type="radio" name="holdReason" value={value} checked={reason === value}
          onChange={() => setReason(value)} required />{value}</label>)}
        <label>Additional notes<textarea value={notes} onChange={e => setNotes(e.target.value)} maxLength={1000} required={reason === "Other reason"} /></label>
        <button className="technician-ticket-start">Confirm hold</button>
      </fieldset>
    </form>}
    {held && <section className="rp-warning"><h3>Job on hold</h3>
      {hold.loading && <p role="status">Loading hold details…</p>}
      {hold.error && <p role="alert">{hold.error} <button onClick={hold.refresh}>Retry</button></p>}
      {hold.items[0] && <p>{hold.items[0].reason} · {localDate(hold.items[0].heldAt, true)}<br />{hold.items[0].notes}</p>}
      <button className="technician-ticket-start" type="button" disabled={busy} onClick={() => save(() => api.delete(base + "/hold"), refresh)}>Resume work</button>
    </section>}
    <TicketEvidence role="technician" ticketId={ticket.id}
      uploadAllowed={["ASSIGNED", "IN_PROGRESS", "ON_HOLD"].includes(ticket.ticketStatus)} />
    <TicketParts role="technician" ticketId={ticket.id}
      requestAllowed={["ASSIGNED", "IN_PROGRESS", "ON_HOLD"].includes(ticket.ticketStatus)} />
    <section><h3>Resident conversation</h3>
      {comments.loading ? <p role="status">Loading comments…</p>
        : comments.error ? <p role="alert">{comments.error} <button onClick={comments.refresh}>Retry</button></p>
        : comments.items.length ? <ul className="rp-surface-list">{comments.items.map(item =>
          <li key={item.id}><strong>{item.author}</strong><p className="rp-description">{item.message}</p><small>{localDate(item.createdAt, true)}</small></li>)}</ul>
        : <p>No comments yet.</p>}
      {ticket.ticketStatus !== "CANCELLED" && <form onSubmit={e => {
        e.preventDefault();
        if (draft.trim()) save(() => api.post(base + "/comments", { message: draft.trim() }), async () => { setDraft(""); await comments.refresh(); });
      }}><label>Reply to the resident<textarea maxLength={1000} required value={draft} onChange={e => setDraft(e.target.value)} /></label>
        <button className="technician-ticket-start" disabled={busy || !draft.trim()}>Send reply</button>
      </form>}
    </section>
    {error && <p role="alert">{error}</p>}
  </div>;
}
