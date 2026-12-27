import { useState } from "react";
import { Bell } from "lucide-react";
import { Action, Avatar, Badge, Card, Page } from "../manager/components/ManagerUI";
import { useManagerList } from "../manager/hooks/useManagerList";
import { useAuth } from "../../context/AuthContext";
import { AdminField, LoadState } from "./AdminShared";
import { adminError, getAdmin, readAdminNotice, updateAdmin } from "./adminApi";

const loadNotices = () => getAdmin("notifications");
const loadProfile = async () => [await getAdmin("settings")];
const loadPreferences = async () => [await getAdmin("notification-preferences")];
const filters = ["All", "Unread", "Tickets", "System", "Announcements"];

export function Notifications() {
  const preferences = useManagerList(loadPreferences, "Could not load notification preferences.");
  return <Page title="Notifications" subtitle="Your Admin alerts and updates">
    {preferences.loading || preferences.error ? <LoadState loading={preferences.loading} error={preferences.error} retry={preferences.refresh} />
      : <NotificationList view={preferences.items[0]} />}
  </Page>;
}

function NotificationList({ view }) {
  const { items, loading, error, refresh } = useManagerList(loadNotices, "Could not load notifications.");
  const [filter, setFilter] = useState(view.defaultFilter);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const unread = items.filter(row => !row.read).length;
  const rows = items.filter(row => filter === "All" || (filter === "Unread" ? !row.read : row.type === filter));
  if (view.unreadFirst) rows.sort((first, second) => Number(first.read) - Number(second.read));

  async function markRead(id) {
    setBusy(true);
    setFailure("");
    try {
      await readAdminNotice(id);
      await refresh();
    } catch (error) {
      setFailure(adminError(error, "Could not mark notifications as read."));
    } finally {
      setBusy(false);
    }
  }

  return <>
    <div className="fx-tabs" aria-label="Filter notifications">
      {filters.map(label => <button type="button" key={label} className={filter === label ? "active" : ""}
        aria-pressed={filter === label} onClick={() => setFilter(label)}>
        {label}{label === "All" ? " (" + items.length + ")" : label === "Unread" ? " (" + unread + ")" : ""}
      </button>)}
      <Action variant="secondary" disabled={!unread || busy} onClick={() => markRead("read-all")}>Mark all read</Action>
    </div>
    {failure && <p role="alert">{failure}</p>}
    {loading || error ? <LoadState loading={loading} error={error} retry={refresh} /> :
      rows.length ? <div className="admin-notices">{rows.map(row => <Card key={row.id}><div className="fx-notification">
        <span className={row.read ? "admin-notice-dot" : "admin-notice-dot fx-unread-dot"} aria-label={row.read ? "Read" : "Unread"} />
        <span className="admin-notice-icon"><Bell size={22} aria-hidden="true" /></span>
        <div><strong>{row.title}</strong> <Badge>{row.type}</Badge><p>{row.body}</p></div>
        <div className="admin-notice-action"><small>{row.createdAt?.replace("T", " ")}</small>
          {!row.read && <Action variant="secondary" disabled={busy} onClick={() => markRead(row.id)}>Mark read</Action>}
        </div>
      </div></Card>)}</div> : <Card><p>No notifications in this view.</p></Card>}
  </>;
}

export function Settings() {
  const data = useManagerList(loadProfile, "Could not load the Admin profile.");
  const [tab, setTab] = useState("My Profile");
  return <Page title="Settings" subtitle="Admin profile and security">
    <div className="admin-settings-layout">
      <Card className="admin-settings-nav">
        {["My Profile", "Security", "Notifications"].map(label => <button key={label} type="button"
          className={tab === label ? "selected" : ""} aria-pressed={tab === label} onClick={() => setTab(label)}>{label}</button>)}
      </Card>
      {tab === "My Profile" && (data.loading || data.error ? <LoadState loading={data.loading} error={data.error} retry={data.refresh} />
        : <ProfileForm saved={data.items[0]} refresh={data.refresh} />)}
      {tab === "Security" && <div className="fx-grid two">
        <SettingsForm title="Change Password" endpoint="settings/password" initial={{ currentPassword: "", newPassword: "", confirmPassword: "" }}
          onSaved={({ logout }) => logout()} render={field => <>
            <AdminField label="Current password" type="password" autoComplete="current-password" required {...field("currentPassword")} />
            <AdminField label="New password" type="password" autoComplete="new-password" minLength={8} required {...field("newPassword")} />
            <AdminField label="Confirm new password" type="password" autoComplete="new-password" minLength={8} required {...field("confirmPassword")} />
          </>} />
        <Card title="Two-factor authentication"><p>Two-factor enrollment is not implemented in Fixora.</p></Card>
      </div>}
      {tab === "Notifications" && <NotificationSettings />}
    </div>
  </Page>;
}

function ProfileForm({ saved, refresh }) {
  return <SettingsForm title="Profile Information" endpoint="settings" initial={{ ...saved, currentPassword: "" }}
    onSaved={({ updateProfile, result }) => { updateProfile(result); refresh(); }} render={(field, form) =>
      <div className="admin-profile-form"><Avatar name={form.firstName + " " + form.lastName} />
        <div className="fx-form-grid">
          <AdminField label="First name" required maxLength={100} {...field("firstName")} />
          <AdminField label="Last name" required maxLength={100} {...field("lastName")} />
          <AdminField label="Email" required type="email" maxLength={150} {...field("email")} />
          <AdminField label="Phone" type="tel" maxLength={20} {...field("phone")} />
          <AdminField label="Role" value="Administrator" readOnly />
          {form.email.trim().toLowerCase() !== saved.email.toLowerCase() && <AdminField label="Current password"
            required type="password" autoComplete="current-password" {...field("currentPassword")} />}
        </div>
      </div>} />;
}

function NotificationSettings() {
  const data = useManagerList(loadPreferences, "Could not load notification preferences.");
  if (data.loading || data.error) return <LoadState loading={data.loading} error={data.error} retry={data.refresh} />;
  return <SettingsForm title="Notification view" endpoint="notification-preferences" initial={data.items[0]}
    render={(field, form, setForm) => <>
      <AdminField label="Default filter" required options={filters.map(value => ({ label: value, value }))} {...field("defaultFilter")} />
      <label className="fx-check"><input type="checkbox" checked={form.unreadFirst}
        onChange={event => setForm({ ...form, unreadFirst: event.target.checked })} /> Show unread notifications first</label>
    </>} />;
}

function SettingsForm({ title, endpoint, initial, render, onSaved }) {
  const { logout, updateProfile } = useAuth();
  const [form, setForm] = useState(initial);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const field = key => ({ value: form[key], onChange: value => {
    setMessage("");
    setForm(current => ({ ...current, [key]: value }));
  } });

  async function save(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (endpoint.endsWith("/password") && form.newPassword !== form.confirmPassword) {
      setError("The new passwords do not match.");
      return;
    }
    setSaving(true);
    try {
      const result = await updateAdmin(endpoint, form);
      if (result) setForm({ ...result, ...(endpoint === "settings" && { currentPassword: "" }) });
      setMessage("Changes saved.");
      onSaved?.({ logout, updateProfile, result });
    } catch (failure) {
      setError(adminError(failure, "Could not save your changes."));
    } finally {
      setSaving(false);
    }
  }
  return <Card title={title}>
    <form onSubmit={save}>
      {render(field, form, setForm)}
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
      <div className="fx-form-actions"><Action type="submit" disabled={saving}>{saving ? "Saving…" : "Save changes"}</Action></div>
    </form>
  </Card>;
}
