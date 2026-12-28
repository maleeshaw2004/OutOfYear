import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import api from "../../lib/api";
import { useManagerList } from "../manager/hooks/useManagerList";
import { ResidentLoad, ResidentStatus } from "../residents/ResidentShared";
import { localDate, statusLabels } from "../residents/residentDisplay";
import TechnicianSidebar from "./TechnicianSidebar";
import LeaveDocument from "../shared/LeaveDocument";
import { getMyMaintenanceTickets } from "./services/technicianService";
import "../residents/ResidentPortal.css";
import "./TechnicianDashboard.css";
import "./TechnicianWorkspace.css";

const workspace = "/technician/workspace";
const get = path => api.get(workspace + path).then(response => response.data);
const loadProfile = () => get("/profile").then(profile => [profile]);
const loadPerformance = () => get("/performance").then(data => [data]);
const loadLeave = () => get("/leave");
const loadAlerts = () => get("/notifications");
const message = error => error.response?.data?.message || "Could not complete the request. Please try again.";
const todayInColombo = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo" }).format(new Date());

export function TechnicianPage({ title, action, children }) {
  return <div className="rp-shell tech-workspace"><TechnicianSidebar />
    <main className="rp-main"><header className="rp-heading rp-page-heading"><h1>{title}</h1>{action}</header>{children}</main>
  </div>;
}

export function TechnicianWorklist({ history = false }) {
  const jobs = useManagerList(getMyMaintenanceTickets, "Could not load jobs.");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [sort, setSort] = useState("priority");
  const [page, setPage] = useState(0);
  const today = todayInColombo();
  const work = jobs.items.filter(job => ["COMPLETED", "CANCELLED"].includes(job.ticketStatus) === history);
  const urgency = ["URGENT", "HIGH", "MEDIUM", "LOW"];
  const query = search.trim().toLowerCase();
  const filtered = work.filter(job => (!status || job.ticketStatus === status) && (!priority || job.priority === priority)
    && (String(job.id).includes(query.replace(/^#t?/i, "")) || job.title.toLowerCase().includes(query)))
    .sort((a, b) => sort === "new" ? b.id - a.id :
      (sort === "priority" ? urgency.indexOf(a.priority) - urgency.indexOf(b.priority) : 0)
      || (a.dueDate || "9999").localeCompare(b.dueDate || "9999") || b.id - a.id);
  const current = Math.min(page, Math.max(0, Math.ceil(filtered.length / 6) - 1));
  return <TechnicianPage title={history ? "Work History" : "My Worklist"} action={<button onClick={jobs.refresh}>Refresh list</button>}>
    <ResidentLoad source={jobs} showWhenEmpty>
    {!history && <div className="rp-grid tech-stats">
      {[["Assigned to me", work.length], ["In progress", work.filter(job => job.ticketStatus === "IN_PROGRESS").length],
        ["Due today", work.filter(job => job.dueDate === today).length], ["Overdue", work.filter(job => job.dueDate && job.dueDate < today).length]]
        .map(([label, count]) => <div className="rp-card" key={label}>{label}<strong>{count}</strong></div>)}
    </div>}
    <section className="rp-card"><h2>{history ? "Completed and cancelled jobs" : "Assigned jobs queue"}</h2>
      <div className="tech-filters">
        <label>Search<input type="search" placeholder="Ticket ID or issue" value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} /></label>
        <label>Status<select value={status} onChange={e => { setStatus(e.target.value); setPage(0); }}>
          <option value="">All statuses</option>{Object.entries(statusLabels).filter(([key]) => key !== "OPEN" && ["COMPLETED", "CANCELLED"].includes(key) === history)
            .map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></label>
        <label>Priority<select value={priority} onChange={e => { setPriority(e.target.value); setPage(0); }}>
          <option value="">All priorities</option>{urgency.map(value => <option key={value}>{value}</option>)}</select></label>
        <label>Sort by<select value={sort} onChange={e => { setSort(e.target.value); setPage(0); }}>
          <option value="priority">Priority, then due date</option><option value="due">Due date</option><option value="new">Newest first</option></select></label>
      </div>
      {filtered.length ? <ul className="rp-list rp-ticket-list">{filtered.slice(current * 6, (current + 1) * 6).map(job => <li key={job.id}>
        <div><strong>#{job.id} · {job.title}</strong><p>{job.propertyName} · {job.buildingName} · Room {job.unitNumber}</p></div>
        <span className="rp-status">{job.priority}</span><small>Due {localDate(job.dueDate)}</small>
        <ResidentStatus value={job.ticketStatus} /><Link className="rp-primary" to={"/technician/maintenance-tickets/" + job.id}>Open job →</Link>
      </li>)}</ul> : <p className="rp-muted">No jobs match these filters.</p>}
      {filtered.length > 6 && <div className="rp-actions"><button onClick={() => setPage(current - 1)} disabled={!current}>Previous</button>
        <span>Page {current + 1} of {Math.ceil(filtered.length / 6)}</span>
        <button onClick={() => setPage(current + 1)} disabled={(current + 1) * 6 >= filtered.length}>Next</button></div>}
    </section></ResidentLoad>
  </TechnicianPage>;
}

export function TechnicianProfile() {
  const source = useManagerList(loadProfile, "Could not load your profile.");
  return <TechnicianPage title="Technician Profile"><ResidentLoad source={source} empty="Profile unavailable.">
    <ProfileForm initial={source.items[0]} />
  </ResidentLoad></TechnicianPage>;
}

function ProfileForm({ initial }) {
  const { updateProfile } = useAuth();
  const [profile, setProfile] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(event) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      const { firstName, lastName, phone } = draft;
      const { data } = await api.put(workspace + "/profile", { firstName, lastName, phone });
      setProfile(data); setDraft(data); updateProfile(data); setNotice("Profile saved.");
    } catch (failure) { setError(message(failure)); } finally { setBusy(false); }
  }

  return <><div className="rp-card rp-profile-banner"><span>{profile.firstName?.[0]}</span><div>
    <h2>{profile.firstName} {profile.lastName}</h2><p>{profile.properties.map(property => property.name).join(", ") || "Technician"}</p>
  </div></div><div className="rp-grid rp-detail-grid">
    <section className="rp-card"><h2>Personal information</h2><form onSubmit={save}><fieldset className="rp-form" disabled={busy}>
      {[["firstName", "First name"], ["lastName", "Last name"], ["phone", "Phone"]].map(([key, label]) =>
        <label key={key}>{label}<input required={key !== "phone"} maxLength={key === "phone" ? 30 : 100} value={draft[key]} onChange={e => setDraft({ ...draft, [key]: e.target.value })} /></label>)}
      <label>Email<input value={profile.email} readOnly /></label>
      <label>Specialization<input value={profile.specialization || ""} readOnly /></label>
      <label>Qualification<input value={profile.qualification || ""} readOnly /></label>
      {error && <p className="rp-wide rp-error" role="alert">{error}</p>}{notice && <p role="status">{notice}</p>}
      <div className="rp-actions rp-wide"><button type="button" onClick={() => { setDraft(profile); setError(""); setNotice(""); }}>Cancel</button>
        <button className="rp-primary">Save changes</button></div>
    </fieldset></form></section>
    <section className="rp-card"><h2>Account and work</h2><ul className="rp-surface-list">
      {[["maintenance-tickets","My worklist"], ["leave","Request leave"], ["performance","Performance"], ["notifications","Notifications"]].map(([path,label]) =>
        <li key={path}><Link to={"/technician/" + path}>{label} →</Link></li>)}
    </ul></section>
  </div></>;
}

export function TechnicianPerformance() {
  const source = useManagerList(loadPerformance, "Could not load performance.");
  const data = source.items[0];
  return <TechnicianPage title="Technician Performance"><ResidentLoad source={source} empty="No performance information yet.">
    {data && <><div className="rp-grid rp-stats">
      {[["Jobs completed", data.completed], ["Reviews approved", data.approved], ["Resident satisfaction", data.rating == null ? "—" : data.rating + " / 5"]]
        .map(([label, value]) => <div className="rp-card" key={label}>{label}<strong>{value}</strong></div>)}
    </div><div className="rp-grid rp-detail-grid"><section className="rp-card"><h2>Performance breakdown</h2>
      <dl className="rp-metadata"><dt>Job completion</dt><dd>{data.completed} of {data.assigned} assigned jobs</dd>
        <dt>Accepted repairs</dt><dd>{data.approved} of {data.submitted} reviewed submissions</dd>
        <dt>Resident feedback</dt><dd>{data.ratings} ratings received</dd></dl>
    </section><section className="rp-card"><h2>Skills and recent reviews</h2><p>{data.skills.join(" · ") || "No skills recorded."}</p>
      {data.feedback.length ? <ul className="rp-surface-list">{data.feedback.map(item => <li key={item.id}>
        <strong>{item.rating}/5</strong><p>{item.comment}</p><small>{localDate(item.createdAt)}</small>
      </li>)}</ul> : <p>No resident reviews yet.</p>}
    </section></div></>}
  </ResidentLoad></TechnicianPage>;
}

export function TechnicianLeave() {
  const profile = useManagerList(loadProfile, "Could not load assigned properties.");
  const leave = useManagerList(loadLeave, "Could not load leave requests.");
  const jobs = useManagerList(getMyMaintenanceTickets, "Could not load current jobs.");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setError(""); setNotice(""); setBusy(true);
    try {
      await api.post(workspace + "/leave", { ...data, propertyId: Number(data.propertyId) });
      form.reset(); setFrom(""); setTo(""); setNotice("Leave requested."); await leave.refresh();
    } catch (failure) { setError(message(failure)); } finally { setBusy(false); }
  }
  const active = jobs.items.filter(job => ["ASSIGNED", "IN_PROGRESS", "ON_HOLD", "PENDING_REVIEW"].includes(job.ticketStatus)).length;
  return <TechnicianPage title="Request Leave"><div className="rp-grid rp-detail-grid">
    <section className="rp-card"><h2>Request time off</h2><ResidentLoad source={profile} empty="No technician profile available.">
      {profile.items[0]?.properties.length ? <form onSubmit={submit}><fieldset className="rp-form" disabled={busy}>
        <label>Leave type<select name="kind" required>{["Sick","Personal","Religious","Other"].map(kind => <option key={kind} value={kind.toUpperCase()}>{kind}</option>)}</select></label>
        <label>Property<select name="propertyId" required><option value="">Select a property</option>{profile.items[0].properties.map(property => <option key={property.id} value={property.id}>{property.name}</option>)}</select></label>
        <label>From<input type="date" name="startsOn" required min={todayInColombo()} value={from} onChange={e => setFrom(e.target.value)} /></label>
        <label>Through<input type="date" name="endsOn" required min={from || todayInColombo()} value={to} onChange={e => setTo(e.target.value)} /></label>
        {from && to >= from && <p className="rp-wide rp-welcome rp-card">Duration · {(Date.parse(to) - Date.parse(from)) / 86400000 + 1} calendar days</p>}
        <label className="rp-wide">Reason<textarea name="reason" required maxLength={1000} /></label>
        {error && <p className="rp-error rp-wide" role="alert">{error}</p>}{notice && <p role="status">{notice}</p>}
        <button className="rp-primary">Submit request</button>
      </fieldset></form> : <p>An accepted property assignment is required to request leave.</p>}
    </ResidentLoad></section>
    <aside className="rp-card"><h2>Before you submit</h2><p>Your property manager reviews your request.</p>
      <ResidentLoad source={jobs} showWhenEmpty><p className="rp-warning">{active} active jobs. Coordinate coverage before your leave starts.</p></ResidentLoad>
    </aside></div>
    <section className="rp-card"><h2>Leave history</h2><ResidentLoad source={leave} empty="No leave requests yet."><ul className="rp-list">{leave.items.map(item =>
      <li key={item.id}><div><strong>{item.property} · {item.kind}</strong><p>{localDate(item.startsOn)} – {localDate(item.endsOn)}</p>
        <LeaveDocument role="technician" request={item} refresh={leave.refresh} /></div><span className="rp-status">{item.status}</span></li>)}</ul></ResidentLoad></section>
  </TechnicianPage>;
}

export function TechnicianNotifications() {
  const alerts = useManagerList(loadAlerts, "Could not load notifications.");
  const [unread, setUnread] = useState(false);
  const [error, setError] = useState("");
  async function markRead(id) {
    setError("");
    try { await api.patch(workspace + "/notifications/" + id + "/read"); await alerts.refresh(); }
    catch (failure) { setError(message(failure)); }
  }
  const visible = alerts.items.filter(item => !unread || !item.read);
  return <TechnicianPage title="Notifications">
    <section className="rp-card"><div className="rp-filters"><button aria-pressed={!unread} onClick={() => setUnread(false)}>All</button>
      <button aria-pressed={unread} onClick={() => setUnread(true)}>Unread ({alerts.items.filter(item => !item.read).length})</button></div>
    {error && <p role="alert">{error}</p>}
    <ResidentLoad source={alerts} empty="No notifications yet.">
      {visible.length ? <ul className="rp-list">{visible.map(item => <li key={item.id}>
        <div><strong>{item.title}</strong><p>{item.message}</p><small>{localDate(item.createdAt, true)}</small>
          {item.ticketId && <p><Link to={"/technician/maintenance-tickets/" + item.ticketId}>Open job →</Link></p>}</div>
        {!item.read && <button onClick={() => markRead(item.id)}>Mark as read</button>}
      </li>)}</ul> : <p>No unread notifications.</p>}
    </ResidentLoad></section>
  </TechnicianPage>;
}
