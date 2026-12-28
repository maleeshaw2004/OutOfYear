import { useCallback, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useManagerList } from "../../manager/hooks/useManagerList";
import { ResidentLoad, ResidentStatus } from "../ResidentShared";
import { getMyMaintenanceTickets } from "../services/residentMaintenanceService";
import { getFeedback, rateRepair, reopenRepair, residentError } from "../services/residentPortalService";
import TicketEvidence from "../../shared/TicketEvidence";

const ratingFields = [["professionalism", "Professionalism"], ["quality", "Quality of repair"], ["punctuality", "Punctuality"], ["communication", "Communication"]];
const reasonOptions = ["Technician unavailable", "Work not completed", "Unsatisfactory service"];

export default function ResidentRepairFollowup({ reassign = false }) {
  const { id } = useParams();
  return <Followup id={id} key={id + reassign} reassign={reassign} />;
}

function Followup({ id, reassign }) {
  const navigate = useNavigate();
  const tickets = useManagerList(getMyMaintenanceTickets, "Could not load the ticket.");
  const loadFeedback = useCallback(() => reassign ? Promise.resolve([]) : getFeedback(id), [id, reassign]);
  const feedback = useManagerList(loadFeedback, "Could not check submitted feedback.");
  const ticket = tickets.items.find(item => String(item.id) === id);
  const [ratings, setRatings] = useState({});
  const [text, setText] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const title = reassign ? "Reassign Job Request" : "Rate Your Maintenance Service";
  async function submit(event) {
    event.preventDefault();
    setError("");
    if (reassign && !text.trim()) { setError("Explain what still needs fixing."); return; }
    if (reassign && !confirm) { setConfirm(true); return; }
    setBusy(true);
    try {
      if (reassign) await reopenRepair(id, text.trim());
      else await rateRepair(id, { ...ratings, comment: text.trim() });
      navigate("/resident/tickets/" + id);
    } catch (failure) { setError(residentError(failure, "Could not save your request.")); }
    finally { setBusy(false); }
  }
  return <><header className="rp-heading rp-page-heading"><h1>{title}</h1><Link to={"/resident/tickets/" + id}>Back to ticket</Link></header>
    <ResidentLoad source={tickets} empty="Ticket not found.">
      {ticket?.ticketStatus === "COMPLETED" ? <div className="rp-grid rp-detail-grid">
        <section className="rp-card"><div className="rp-heading"><h2>{ticket.title}</h2><ResidentStatus value={ticket.ticketStatus} /></div>
          <p>#{ticket.id} · {ticket.propertyName} · {ticket.buildingName} · Room {ticket.unitNumber}</p>
          <p>{ticket.technicianName || "No technician recorded"}</p><p className="rp-description">{ticket.description}</p>
          {reassign && <TicketEvidence role="resident" ticketId={id} uploadAllowed />}
          {!reassign && <Link to={"/resident/tickets/" + id + "/reassign"}>Still unresolved? Request reassignment →</Link>}
        </section>
        <section className="rp-card"><h2>{reassign ? "Why do you need reassignment?" : "Share your feedback"}</h2>
          {!reassign && feedback.error && <p role="alert">{feedback.error} <button onClick={feedback.refresh}>Retry</button></p>}
          {!reassign && feedback.items.some(item => item.currentRepair) ? <p>Feedback has already been submitted for this repair.</p>
            : (reassign || (!feedback.loading && !feedback.error && ticket.technicianId)) && <form onSubmit={submit}><fieldset className="rp-form" disabled={busy}>
              {!reassign && <><fieldset className="rp-wide tech-stars"><legend>Overall rating</legend>
                {[1,2,3,4,5].map(value => <label key={value}><input type="radio" name="rating" required checked={ratings.rating === value}
                  onChange={() => setRatings({ ...ratings, rating: value })} /> <span aria-hidden="true">{value <= ratings.rating ? "★" : "☆"}</span><small>{value} out of 5</small></label>)}
              </fieldset>{ratingFields.map(([key, label]) => <label key={key}>{label}<select value={ratings[key] || ""}
                onChange={e => setRatings({ ...ratings, [key]: Number(e.target.value) || null })}><option value="">Optional</option>
                {[1,2,3,4,5].map(value => <option key={value} value={value}>{value} out of 5</option>)}</select></label>)}</>}
              {reassign && !confirm && <div className="rp-actions rp-wide">{reasonOptions.map(reason => <button type="button" key={reason} onClick={() => setText(reason)}>{reason}</button>)}</div>}
              {confirm ? <div className="rp-wide rp-warning"><strong>Confirm your reassignment request</strong><p className="rp-description">{text}</p></div>
                : <label className="rp-wide">{reassign ? "Reason for reassignment" : "Tell us more (optional)"}
                  <textarea value={text} required={reassign} maxLength={500} onChange={e => setText(e.target.value)} /></label>}
              {error && <p className="rp-error rp-wide" role="alert">{error}</p>}
              <div className="rp-actions rp-wide">
                {confirm && <button type="button" onClick={() => setConfirm(false)}>Edit request</button>}
                <button className="rp-primary">{reassign ? (confirm ? "Submit reassignment" : "Review request") : "Submit feedback"}</button>
              </div>
            </fieldset></form>}
        </section>
      </div> : <p>This action is available for completed repairs.</p>}
    </ResidentLoad>
  </>;
}
