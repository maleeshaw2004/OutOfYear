import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { Action, Card, Page } from "../manager/components/ManagerUI";
import { useManagerList } from "../manager/hooks/useManagerList";
import { useAuth } from "../../context/AuthContext";
import { AdminField, LoadState } from "./AdminShared";
import { adminError, getAdmin, readAdminNotice, updateAdmin } from "./adminApi";

const loadNotices = () => getAdmin("notifications");

export function Notifications() {
  const { items, loading, error, refresh } = useManagerList(loadNotices, "Could not load notifications.");
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState("");

  async function markRead(id) {
    setBusy(true);
    setSaveError("");
    try {
      await readAdminNotice(id);
      await refresh();
    } catch (failure) {
      setSaveError(adminError(failure, "Could not mark notifications as read."));
    } finally {
      setBusy(false);
    }
  }

  return <Page title="Notifications" subtitle="Updates from your Admin workspace"
    action={<Action variant="secondary" disabled={busy || !items.some(row => !row.read)}
      onClick={() => markRead("read-all")}>Mark all as read</Action>}>
    {saveError && <p role="alert">{saveError}</p>}
    {loading || error ? <LoadState loading={loading} error={error} retry={refresh} />
      : items.length ? items.map(row => <Card key={row.id}>
        <div className="fx-notification">
          <Bell size={20} aria-hidden="true" />
          <div><strong>{row.title}</strong><p>{row.body}</p>
            <small className="fx-muted">{new Date(row.createdAt).toLocaleString("en-LK")}</small></div>
          {!row.read && <Action variant="secondary" disabled={busy} onClick={() => markRead(row.id)}>Mark as read</Action>}
        </div>
      </Card>) : <Card><p>No notifications yet.</p></Card>}
  </Page>;
}

export function Settings() {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getAdmin("settings", { signal: controller.signal }).then(setProfile).catch(failure => {
      if (!controller.signal.aborted) setError(adminError(failure, "Could not load your settings."));
    });
    return () => controller.abort();
  }, [revision]);

  return <Page title="Settings" subtitle="Manage your Admin profile">
    {profile ? <><ProfileForm profile={profile} /><PasswordForm /></>
      : <LoadState loading={!error} error={error} retry={() => { setError(""); setRevision(value => value + 1); }} />}
  </Page>;
}

function ProfileForm({ profile }) {
  const [form, setForm] = useState({ ...profile, currentPassword: "" });
  const [savedEmail, setSavedEmail] = useState(profile.email);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const { updateProfile } = useAuth();
  const field = key => ({ value: form[key], onChange: value => {
    setForm(current => ({ ...current, [key]: value }));
    setMessage("");
  } });

  async function save(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);
    try {
      const saved = await updateAdmin("settings", form);
      setForm({ ...saved, currentPassword: "" });
      setSavedEmail(saved.email);
      updateProfile(saved);
      setMessage("Profile saved.");
    } catch (failure) {
      setError(adminError(failure, "Could not save your profile."));
    } finally {
      setSaving(false);
    }
  }

  return <Card title="Profile details">
    <form onSubmit={save}>
      <div className="fx-form-grid">
        <AdminField label="First name" required maxLength={100} {...field("firstName")} />
        <AdminField label="Last name" required maxLength={100} {...field("lastName")} />
        <AdminField label="Email" required type="email" maxLength={150} {...field("email")} />
        <AdminField label="Phone" type="tel" maxLength={20} {...field("phone")} />
        <AdminField label="Role" value="Administrator" readOnly />
        {form.email.trim().toLowerCase() !== savedEmail.toLowerCase() && <AdminField label="Current password"
          required type="password" autoComplete="current-password" {...field("currentPassword")} />}
      </div>
      {error && <p className="fx-form-error" role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      <div className="fx-form-actions"><Action type="submit" disabled={saving}>{saving ? "Saving…" : "Save profile"}</Action></div>
    </form>
  </Card>;
}

function PasswordForm() {
  const emptyForm = { currentPassword: "", newPassword: "", confirmPassword: "" };
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const { logout } = useAuth();
  const field = key => ({ value: form[key], onChange: value => setForm(current => ({ ...current, [key]: value })) });

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      await updateAdmin("settings/password", form);
      logout();
    } catch (failure) {
      setError(adminError(failure, "Could not update your password."));
    } finally {
      setSaving(false);
    }
  }

  return <Card title="Change password"><form onSubmit={submit}>
    <p className="fx-muted">Sign in again after updating your password.</p>
    <AdminField label="Current password" name="old-password" required type="password" autoComplete="current-password" {...field("currentPassword")} />
    <AdminField label="New password" required type="password" minLength={8} autoComplete="new-password" {...field("newPassword")} />
    <AdminField label="Confirm new password" required type="password" minLength={8} autoComplete="new-password" {...field("confirmPassword")} />
    {error && <p className="fx-form-error" role="alert">{error}</p>}
    <div className="fx-form-actions"><Action type="submit" disabled={saving}>{saving ? "Saving…" : "Update password"}</Action></div>
  </form></Card>;
}
