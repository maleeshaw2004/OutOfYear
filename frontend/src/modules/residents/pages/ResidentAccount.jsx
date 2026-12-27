import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { CalendarDays, Droplets, Megaphone, Zap } from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { useManagerList } from "../../manager/hooks/useManagerList";
import { ResidentLoad } from "../ResidentShared";
import { localDate } from "../residentDisplay";
import ResidentPreferences from "./ResidentPreferences";
import { changePassword, getNotices, getNotifications, getProfile, getProperties, markRead, residentError, saveProfile } from "../services/residentPortalService";

export function ResidentNotices() {
  const notices = useManagerList(getNotices, "Unable to load notices.");
  const [filter, setFilter] = useState("All notices");
  const { hash } = useLocation();
  const matches = notices.items.filter(notice => filter === "All notices" || notice.type === filter);
  const filters = [["All notices", "All notices"], ["Water Cut", "Water"], ["Power Cut", "Power"], ["Festival", "Events"], ["Maintenance", "Maintenance"], ["General", "General"]];
  return <><header className="rp-heading rp-page-heading"><h1>Notices &amp; Announcements</h1></header>
    <section className="rp-card"><h2>Property notices</h2><p className="rp-muted">Updates and planned maintenance for your accommodation.</p>
    <div className="rp-filters" role="group" aria-label="Notice categories">{filters.map(([value, label]) => <button key={value}
      aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>)}</div>
    <ResidentLoad source={notices} empty="No notices have been published for your accommodation.">
      {matches.length ? matches.map(notice => {
        const Icon = ({ "Water Cut": Droplets, "Power Cut": Zap, Festival: CalendarDays })[notice.type] || Megaphone;
        return <details className="rp-notice" open={hash === "#notice-" + notice.id || undefined} id={"notice-" + notice.id} key={notice.id}>
          <summary><span className="rp-notice-icon"><Icon size={20} aria-hidden="true" /></span><span>
            <strong>{notice.title}</strong><small>{notice.type} · {localDate(notice.startsAt)}</small>
          </span></summary>
          <div className="rp-notice-body"><p>{notice.property} · {notice.area}</p>
            <p>{localDate(notice.startsAt, true)} – {localDate(notice.endsAt, true)}</p>
            <p className="rp-description">{notice.description}</p></div>
        </details>;
      }) : <p className="rp-muted">No notices in this category.</p>}
    </ResidentLoad></section></>;
}

export function ResidentNotifications() {
  const alerts = useManagerList(getNotifications, "Unable to load notifications.");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function read(id) {
    setError("");
    setBusy(true);
    try {
      await markRead(id);
      await alerts.refresh();
    } catch (failure) {
      setError(residentError(failure, "Could not update notifications."));
    } finally {
      setBusy(false);
    }
  }

  return <><header className="rp-heading rp-page-heading"><h1>Notifications</h1>
    <button disabled={busy || !alerts.items.some(alert => !alert.read)} onClick={() => read()}>Mark all as read</button></header>
    {error && <p className="rp-error" role="alert">{error}</p>}
    <section className="rp-card"><ResidentLoad source={alerts} empty="You have no notifications.">
      <ul className="rp-list">{alerts.items.map(alert => <li key={alert.id}>
        <div><strong>{alert.title}</strong><p>{alert.message}</p><p>{localDate(alert.createdAt)}</p>
          {alert.ticketId && <Link to={"/resident/tickets/" + alert.ticketId}>View ticket</Link>}
          {alert.eventId && <Link to={"/resident/notices#notice-" + alert.eventId}>View notice</Link>}
        </div>
        {!alert.read && <button disabled={busy} onClick={() => read(alert.id)}>Mark as read</button>}
      </li>)}</ul>
    </ResidentLoad></section>
  </>;
}

const loadProfile = () => getProfile().then(profile => [profile]);

export function ResidentProfile() {
  const profile = useManagerList(loadProfile, "Unable to load your profile.");
  return <><header className="rp-heading rp-page-heading"><h1>Resident Profile</h1></header>
    <ResidentLoad source={profile} empty="Profile unavailable."><ProfileForm profile={profile.items[0]} /></ResidentLoad>
  </>;
}

function ProfileForm({ profile }) {
  const { updateProfile, logout } = useAuth();
  const properties = useManagerList(getProperties, "Unable to load accommodation.");
  const [saved, setSaved] = useState(profile);
  const [form, setForm] = useState({ ...profile, currentPassword: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const emailChanged = form.email.trim().toLowerCase() !== saved.email.toLowerCase();

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const updated = await saveProfile({ ...form, currentPassword: emailChanged ? form.currentPassword : "" });
      updateProfile(updated);
      setSaved(updated);
      setForm({ ...updated, currentPassword: "" });
      setSuccess("Profile saved.");
    } catch (failure) {
      setError(residentError(failure, "Could not save your profile."));
    } finally {
      setBusy(false);
    }
  }

  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
    setSuccess("");
  }

  return <><section className="rp-card rp-profile-banner"><span aria-hidden="true">{saved.firstName?.[0]?.toUpperCase()}</span>
    <div><h2>{saved.firstName} {saved.lastName}</h2><p>{saved.email}</p><small>Resident</small></div>
  </section>
  <div className="rp-grid rp-detail-grid"><section className="rp-card"><h2>Personal information</h2>
  <form onSubmit={submit}><fieldset className="rp-form" disabled={busy}>
    <label>Username<input value={saved.username} readOnly /></label>
    <label>First name<input name="firstName" value={form.firstName} onChange={change} required maxLength={100} autoComplete="given-name" /></label>
    <label>Last name<input name="lastName" value={form.lastName} onChange={change} required maxLength={100} autoComplete="family-name" /></label>
    <label>Email<input type="email" name="email" value={form.email} onChange={change} required maxLength={150} autoComplete="email" /></label>
    <label>Phone (optional)<input type="tel" name="phone" value={form.phone} onChange={change} autoComplete="tel" placeholder="077 123 4567 or +94 77 123 4567" /></label>
    {emailChanged && <label>Current password<input type="password" name="currentPassword" value={form.currentPassword} onChange={change} required autoComplete="current-password" /></label>}
    {error && <p className="rp-wide rp-error" role="alert">{error}</p>}
    {success && <p className="rp-wide" role="status">{success}</p>}
    <div className="rp-actions rp-wide"><button type="button" onClick={() => { setForm({ ...saved, currentPassword: "" }); setError(""); setSuccess(""); }}>Cancel</button>
      <button className="rp-primary">{busy ? "Saving…" : "Save changes"}</button></div>
  </fieldset></form></section>
  <section className="rp-card"><h2>Account</h2><ul className="rp-surface-list">
    <li><PasswordForm /></li>
    <li><Link to="/resident/accommodation">My accommodation →</Link>
      <ResidentLoad source={properties} empty="Awaiting room approval."><p>{properties.items[0]?.propertyName} · Room {properties.items[0]?.unitNumber}</p></ResidentLoad></li>
    <li><Link to="/resident/notifications">Notifications →</Link></li>
  </ul><ResidentPreferences /><button onClick={logout}>Sign out</button></section></div></>;
}

function PasswordForm() {
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const newPassword = values.get("newPassword");
    setError("");
    setMessage("");
    if (newPassword !== values.get("confirmPassword")) {
      setError("The new passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      await changePassword({ currentPassword: values.get("currentPassword"), newPassword });
      form.reset();
      setMessage("Password updated.");
    } catch (failure) {
      setError(residentError(failure, "Could not change your password."));
    } finally {
      setBusy(false);
    }
  }

  return <details><summary>Change password</summary>
    <form onSubmit={submit}><fieldset className="rp-form rp-password-form" disabled={busy}>
      <label>Current password<input name="currentPassword" type="password" autoComplete="current-password" required /></label>
      <label>New password<input name="newPassword" type="password" autoComplete="new-password" minLength={8} maxLength={72} required /></label>
      <label>Confirm new password<input name="confirmPassword" type="password" autoComplete="new-password" minLength={8} maxLength={72} required /></label>
      {error && <p role="alert" className="rp-error">{error}</p>}
      {message && <p role="status">{message}</p>}
      <button className="rp-primary" type="submit">{busy ? "Saving…" : "Update password"}</button>
    </fieldset></form>
  </details>;
}

