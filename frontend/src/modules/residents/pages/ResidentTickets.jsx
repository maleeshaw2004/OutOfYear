import { useCallback, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useManagerList } from "../../manager/hooks/useManagerList";
import { ResidentLoad, ResidentStatus } from "../ResidentShared";
import { localDate, statusLabels } from "../residentDisplay";
import { createMaintenanceTicket, getMyMaintenanceTickets } from "../services/residentMaintenanceService";
import { getActivity, getCategories, getFeedback, getPhoto, getProperties, getSimilar, rateRepair, reopenRepair, residentError } from "../services/residentPortalService";
import { addComment, getComments } from "../services/residentPortalService";

export function ResidentTickets() {
  const tickets = useManagerList(getMyMaintenanceTickets, "Unable to load tickets.");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [group, setGroup] = useState("All tickets");
  const [oldest, setOldest] = useState(false);
  const [page, setPage] = useState(0);
  const query = search.trim().toLowerCase();
  const belongs = (ticket, list) => list === "All tickets" || (list === "Resolved"
    ? ticket.ticketStatus === "COMPLETED" : !["COMPLETED", "CANCELLED"].includes(ticket.ticketStatus));
  const matches = tickets.items.filter(ticket =>
    belongs(ticket, group) && (!status || ticket.ticketStatus === status)
    && (!query || (/^#?t?\d+$/.test(query) && String(ticket.id).includes(query.replace(/^#?t?/, ""))) || ticket.title.toLowerCase().includes(query)),
  );
  if (oldest) matches.reverse();
  const visible = matches.slice(page * 6, (page + 1) * 6);
  return <>
    <header className="rp-heading rp-page-heading"><h1>My Maintenance Tickets</h1></header>
    <section className="rp-card">
    <div className="rp-heading"><div><h2>My tickets</h2><p className="rp-muted">Track your maintenance requests and follow their progress.</p></div><Link className="rp-primary" to="new">+ Report an issue</Link></div>
    <div className="rp-filters" role="group" aria-label="Ticket groups">{["Ongoing", "Resolved", "All tickets"].map(list => <button key={list}
      aria-pressed={list === group} onClick={() => { setGroup(list); setStatus(""); setPage(0); }}>{list} ({tickets.items.filter(ticket => belongs(ticket, list)).length})</button>)}</div>
    <div className="rp-filter-grid">
      <label>Search by ticket ID or title<input type="search" value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} /></label>
      <label>Status<select value={status} onChange={e => { setStatus(e.target.value); setPage(0); }}>
        <option value="">All statuses</option>{Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select></label>
      <label>Sort<select value={String(oldest)} onChange={e => { setOldest(e.target.value === "true"); setPage(0); }}>
        <option value="false">Newest first</option><option value="true">Oldest first</option>
      </select></label>
    </div>
    <ResidentLoad source={tickets} empty="No tickets yet.">
      {matches.length ? <><ul className="rp-list rp-ticket-list">{visible.map(ticket => <li key={ticket.id}>
        <div><strong>#{ticket.id} · {ticket.title}</strong><p>{ticket.buildingName} · Room {ticket.unitNumber} · {localDate(ticket.createdAt)}</p></div>
        <ResidentStatus value={ticket.ticketStatus} />
        <Link to={String(ticket.id)} aria-label={"View ticket " + ticket.id}>View details →</Link>
      </li>)}</ul><div className="rp-heading rp-pagination"><span>{page * 6 + 1}–{page * 6 + visible.length} of {matches.length} tickets</span>
        {matches.length > 6 && <div><button disabled={!page} onClick={() => setPage(page - 1)}>Previous</button>
          <button disabled={(page + 1) * 6 >= matches.length} onClick={() => setPage(page + 1)}>Next</button></div>}
      </div></> : <p>No tickets match your search.</p>}
    </ResidentLoad></section>
  </>;
}

export function ResidentTicketForm() {
  const properties = useManagerList(getProperties, "Unable to load accommodation.");
  const categories = useManagerList(getCategories, "Unable to load maintenance categories.");
  const [form, setForm] = useState({ unitId: "", category: "", title: "", description: "", priority: "MEDIUM" });
  const [photo, setPhoto] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
    setSimilar([]);
  }

  async function submit(allowSimilar) {
    const property = properties.items.find(item => String(item.unitId) === form.unitId);
    if (!property || !form.title.trim() || !form.description.trim()) {
      setError("Choose a room and enter a title and description.");
      return;
    }
    if (photo && (!["image/jpeg", "image/png"].includes(photo.type) || photo.size > 5 * 1024 * 1024)) {
      setError("Choose a JPEG or PNG photo up to 5 MB.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      if (!allowSimilar) {
        const duplicates = await getSimilar(form.unitId, form.title.trim());
        if (duplicates.length) {
          setSimilar(duplicates);
          return;
        }
      }
      const data = new FormData();
      Object.entries(form).forEach(([key, value]) => data.set(key, value.trim()));
      data.set("propertyId", property.propertyId);
      data.set("allowSimilar", String(allowSimilar));
      if (photo) data.set("photo", photo);
      const ticket = await createMaintenanceTicket(data);
      navigate("/resident/tickets/" + ticket.id);
    } catch (failure) {
      if (!allowSimilar && failure.response?.status === 409) {
        const duplicates = await getSimilar(form.unitId, form.title.trim()).catch(() => []);
        if (duplicates.length) {
          setSimilar(duplicates);
          return;
        }
      }
      setError(residentError(failure, "Could not submit your ticket."));
    } finally {
      setBusy(false);
    }
  }

  if (similar.length) return <>
    <header className="rp-heading rp-page-heading"><h1>Similar Ticket Found</h1></header>
    <section className="rp-card"><div className="rp-warning" role="status">
      <h2>A similar ticket was found</h2><p>Review the existing request before reporting a separate issue.</p>
    </div>
    <ul className="rp-surface-list">{similar.map(ticket => <li key={ticket.id}>
      <div className="rp-heading"><Link to={"/resident/tickets/" + ticket.id}>#{ticket.id} · {ticket.title}</Link><ResidentStatus value={ticket.status} /></div>
    </li>)}</ul>
    {error && <p className="rp-error" role="alert">{error}</p>}
    <div className="rp-actions">
      <button className="rp-primary" type="button" disabled={busy} onClick={() => submit(true)}>Report a different issue</button>
      <button type="button" disabled={busy} onClick={() => setSimilar([])}>Edit request</button>
      <Link to="/resident/tickets">Cancel</Link>
    </div></section>
  </>;
  return <><header className="rp-heading rp-page-heading"><h1>Create Maintenance Ticket</h1><Link to="/resident/tickets">Back to tickets</Link></header>
    <section className="rp-card"><ResidentLoad source={properties} empty="You need an approved room to report an issue.">
      <ResidentLoad source={categories} empty="No maintenance categories are available.">
        <h2>Report an issue</h2><p className="rp-muted">Tell us about the maintenance issue in your apartment.</p>
        <div className="rp-grid rp-detail-grid">
        <form onSubmit={event => { event.preventDefault(); submit(false); }}>
          <fieldset disabled={busy} className="rp-form">
            <label className="rp-wide">Issue title<input required maxLength={150} name="title" placeholder="e.g. AC not cooling" value={form.title} onChange={change} /></label>
            <label>Room<select name="unitId" value={form.unitId} onChange={change} required>
              <option value="">Select your room</option>{properties.items.map(item => <option key={item.unitId} value={item.unitId}>{item.propertyName} · {item.buildingName} · {item.unitNumber}</option>)}
            </select></label>
            <label>Category<select name="category" value={form.category} onChange={change} required>
              <option value="">Select a category</option>{categories.items.map(category => <option key={category}>{category}</option>)}
            </select></label>
            <label>Priority<select name="priority" value={form.priority} onChange={change}>
              {["LOW", "MEDIUM", "HIGH", "URGENT"].map(priority => <option key={priority} value={priority}>{priority[0] + priority.slice(1).toLowerCase()}</option>)}
            </select></label>
            <label className="rp-wide">Description<textarea required maxLength={4000} name="description" value={form.description} onChange={change} /></label>
            <div className="rp-wide rp-upload" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); if (!busy) setPhoto(e.dataTransfer.files[0] || null); }}>
              <label>Choose or drop a photo (JPEG or PNG, up to 5 MB)
                <input type="file" accept="image/jpeg,image/png" onChange={e => {
                  setPhoto(e.target.files[0] || null);
                  e.target.value = "";
                }} />
              </label>
              {photo && <p>{photo.name} <button type="button" onClick={() => setPhoto(null)}>Remove</button></p>}
            </div>
            {error && <p className="rp-wide rp-error" role="alert">{error}</p>}
            <div className="rp-actions rp-wide"><Link to="/resident/tickets">Cancel</Link><button className="rp-primary">{busy ? "Submitting…" : "Submit ticket"}</button></div>
          </fieldset>
        </form>
        <aside className="rp-form-guide"><h2>Before you submit</h2>
          <ul><li>Describe the problem and where it happens.</li><li>Choose the category that best fits.</li><li>Add a photo if it helps explain the issue.</li></ul>
          <Link to="/resident/tickets">Check your tickets for a similar issue →</Link>
        </aside></div>
      </ResidentLoad>
    </ResidentLoad></section>
  </>;
}

export function ResidentTicketDetail() {
  const { id } = useParams();
  return <TicketDetail key={id} id={id} />;
}

function TicketDetail({ id }) {
  const tickets = useManagerList(getMyMaintenanceTickets, "Unable to load the ticket.");
  const loadActivity = useCallback(() => getActivity(id), [id]);
  const loadFeedback = useCallback(() => getFeedback(id), [id]);
  const loadComments = useCallback(() => getComments(id), [id]);
  const activity = useManagerList(loadActivity, "Unable to load activity.");
  const feedback = useManagerList(loadFeedback, "Unable to load technician feedback.");
  const comments = useManagerList(loadComments, "Unable to load ticket comments.");
  const [draft, setDraft] = useState("");
  const [rating, setRating] = useState("");
  const [comment, setComment] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const ticket = tickets.items.find(item => String(item.id) === id);

  async function downloadPhoto() {
    setError("");
    try {
      const photo = await getPhoto(id);
      const url = URL.createObjectURL(photo);
      const link = document.createElement("a");
      link.href = url;
      link.download = "ticket-" + id + (photo.type === "image/png" ? ".png" : ".jpg");
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (failure) {
      setError(residentError(failure, "The ticket photo is unavailable."));
    }
  }

  async function save(action, success, clear) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await action();
      clear();
      setMessage(success);
      await Promise.all([tickets.refresh(), activity.refresh(), feedback.refresh(), comments.refresh()]);
    } catch (failure) {
      setError(residentError(failure, "Unable to save your changes."));
    } finally {
      setBusy(false);
    }
  }

  return <><header className="rp-heading rp-page-heading"><h1>Maintenance Ticket Details</h1><Link to="/resident/tickets">Back to my tickets</Link></header>
    {message && <p role="status">{message}</p>}{error && <p role="alert" className="rp-error">{error}</p>}
    <ResidentLoad source={tickets} empty="Ticket not found.">{ticket ? <>
      <div className="rp-heading"><h2>#{ticket.id} · {ticket.title}</h2><ResidentStatus value={ticket.ticketStatus} /></div>
      <div className="rp-grid rp-detail-grid">
      <section className="rp-card rp-form-guide"><h2>Issue details</h2>
        <dl className="rp-grid rp-metadata"><div><dt>Location</dt><dd>{ticket.propertyName} · {ticket.buildingName} · Room {ticket.unitNumber}</dd></div>
          <div><dt>Category and priority</dt><dd>{ticket.category} · {ticket.priority}</dd></div>
          <div><dt>Reported</dt><dd>{localDate(ticket.createdAt)}</dd></div><div><dt>Due date</dt><dd>{localDate(ticket.dueDate)}</dd></div></dl>
        <p className="rp-description">{ticket.description}</p>
        {ticket.photoPath && <button onClick={downloadPhoto}>Download photo</button>}
      </section>
      <section className="rp-card"><h2>Assigned technician</h2><p>{ticket.technicianName || "Awaiting assignment"}</p></section></div>
      <div className="rp-grid rp-detail-grid"><section className="rp-card"><h2>Progress timeline</h2><ResidentLoad source={activity} empty="No activity yet.">
        <ol className="rp-timeline">{activity.items.map(item => <li key={item.id}><strong>{item.description}</strong><small>{localDate(item.happenedAt)}</small></li>)}</ol>
      </ResidentLoad></section>
      <section className="rp-card"><h2>Comments</h2>
        <ResidentLoad source={comments} empty="No comments yet."><ul className="rp-surface-list">{comments.items.map(item => <li key={item.id}>
          <strong>{item.authorRole === "TECHNICIAN" ? item.author : "You"}</strong><p className="rp-description">{item.message}</p><small>{localDate(item.createdAt)}</small>
        </li>)}</ul></ResidentLoad>
        {ticket.ticketStatus !== "CANCELLED" && <form onSubmit={event => {
          event.preventDefault();
          if (draft.trim()) save(() => addComment(id, draft.trim()), "Comment sent to your property manager.", () => setDraft(""));
        }}>
          <label>Message for your property manager<textarea required maxLength={1000} value={draft} onChange={event => setDraft(event.target.value)} /></label>
          <div className="rp-actions"><button className="rp-primary" disabled={busy || !draft.trim()}>Add comment</button></div>
        </form>}
      </section></div>
      {(ticket.ticketStatus === "COMPLETED" || feedback.items.length > 0) && <section className="rp-card"><h2>Technician feedback</h2>
        <ResidentLoad source={feedback} empty="No feedback submitted yet."><ul className="rp-list">{feedback.items.map(item => <li key={item.id}>
          <div>{item.technician} · {item.rating}/5<p>{item.comment}</p></div>
        </li>)}</ul></ResidentLoad>
        {ticket.ticketStatus === "COMPLETED" && ticket.technicianId && !feedback.loading && !feedback.error && !feedback.items.some(item => item.currentRepair) && <form onSubmit={e => {
          e.preventDefault(); save(() => rateRepair(id, { rating: Number(rating), comment }), "Feedback submitted.", () => { setRating(""); setComment(""); });
        }}><fieldset disabled={busy} className="rp-form">
          <label>Rating<select required value={rating} onChange={e => setRating(e.target.value)}><option value="">Choose a rating</option>
            {[1, 2, 3, 4, 5].map(value => <option key={value} value={value}>{value} out of 5</option>)}
          </select></label>
          <label className="rp-wide">Comment (optional)<textarea maxLength={1000} value={comment} onChange={e => setComment(e.target.value)} /></label>
          <button className="rp-primary">Send feedback</button>
        </fieldset></form>}
      </section>}
      {ticket.ticketStatus === "COMPLETED" && <section className="rp-card"><h2>Request reassignment</h2><p>Tell your property manager what still needs fixing.</p>
        <form onSubmit={e => { e.preventDefault(); save(() => reopenRepair(id, reason.trim()), "Reassignment requested. The ticket is open again.", () => setReason("")); }}>
          <fieldset disabled={busy} className="rp-form"><label className="rp-wide">Reason<textarea required maxLength={1000} value={reason} onChange={e => setReason(e.target.value)} /></label>
            <button className="rp-primary" disabled={!reason.trim()}>Reopen ticket</button></fieldset>
        </form>
      </section>}
    </> : <p>Ticket not found.</p>}</ResidentLoad>
  </>;
}

