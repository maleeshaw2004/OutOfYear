import { useEffect, useReducer, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import api from "../../../../lib/api";
import { useAuth } from "../../../../context/AuthContext";
import { Action, Avatar, Card, Field, Page } from "../../components/ManagerUI";

export default function ManagerSettings() {
  const { updateProfile, logout } = useAuth();
  const navigate = useNavigate();
  const { refreshUnread } = useOutletContext();
  const [revision, retry] = useReducer(value => value + 1, 0);
  const [loaded, setLoaded] = useState(null);
  const [form, setForm] = useState(null);
  const [password, setPassword] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [sessionRejected, setSessionRejected] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api.get("/manager/settings", { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        setForm({ ...data, phone: data.phone || "" });
        setLoaded({ revision, email: data.email });
      })
      .catch(failure => {
        if (controller.signal.aborted) return;
        const denied = [401, 403].includes(failure.response?.status);
        setLoaded({ revision, denied, error: denied ? "Sign in again to load your settings."
          : failure.response?.data?.message || "Could not load your settings." });
      });
    return () => controller.abort();
  }, [revision]);

  const current = loaded?.revision === revision ? loaded : null;
  const changingEmail = current?.email && form?.email.trim().toLowerCase() !== current.email.toLowerCase();
  const set = key => value => {
    setSaved(false);
    setForm(values => ({ ...values, [key]: value }));
  };

  function signInAgain() {
    logout();
    navigate("/manager/login", { replace: true });
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setSaved(false);
    setError("");
    try {
      const { data } = await api.put("/manager/settings", {
        ...form, currentPassword: changingEmail ? password : null,
      });
      setForm({ ...data, phone: data.phone || "" });
      setLoaded({ revision, email: data.email });
      setPassword("");
      updateProfile(data);
      refreshUnread();
      setSaved(true);
    } catch (failure) {
      const denied = [401, 403].includes(failure.response?.status);
      setSessionRejected(denied);
      setError(denied ? "Sign in again to save your settings."
        : failure.response?.data?.message || "Could not save your settings.");
    } finally {
      setSaving(false);
    }
  }

  return <Page title="Settings" subtitle="Manage your profile and alert preferences">
    {!current ? <p role="status">Loading settings…</p> : current.error
      ? <p role="alert">{current.error} {current.denied
        ? <button type="button" onClick={signInAgain}>Sign in</button>
        : <button type="button" onClick={retry}>Retry</button>}</p>
      : <form onSubmit={save} className="fx-grid detail">
        <Card title="Your profile">
          <div className="fx-person fx-profile-heading">
            <Avatar name={[form.firstName.trim(), form.lastName.trim()].filter(Boolean).join(" ") || "Manager"} />
            <div><strong>{form.firstName} {form.lastName}</strong><small>Property Manager</small></div>
          </div>
          <div className="fx-form-grid">
            <Field label="First name" value={form.firstName} onChange={set("firstName")} required />
            <Field label="Last name" value={form.lastName} onChange={set("lastName")} required />
            <Field label="Email address" type="email" value={form.email} onChange={set("email")} required />
            <Field label="Phone number" type="tel" value={form.phone} onChange={set("phone")} placeholder="+94 77 123 4567" />
          </div>
          {changingEmail && <label className="fx-field"><span>Current password to change your email</span>
            <input type="password" autoComplete="current-password" value={password} required
              onChange={event => setPassword(event.target.value)} />
          </label>}
        </Card>
        <div className="fx-stack">
          <Card title="Alert preferences">
            <label className="fx-settings-choice">
              <input type="checkbox" checked={form.siteAlerts} onChange={event => set("siteAlerts")(event.target.checked)} />
              <span><strong>Show unread badge</strong><small>Show the unread count beside Notifications.</small></span>
            </label>
            <label className="fx-settings-choice">
              <input type="checkbox" checked={form.emailAlerts} onChange={event => set("emailAlerts")(event.target.checked)} />
              <span><strong>Email alerts</strong><small>Your preference is saved. Email delivery is unavailable.</small></span>
            </label>
          </Card>
          {error && <p role="alert">{error} {sessionRejected &&
            <button type="button" onClick={signInAgain}>Sign in</button>}</p>}
          <div className="fx-form-actions">
            {saved && <span className="fx-text-green" role="status">Changes saved</span>}
            <Action type="submit" disabled={saving || sessionRejected}>{saving ? "Saving…" : "Save Changes"}</Action>
          </div>
        </div>
      </form>}
  </Page>;
}
