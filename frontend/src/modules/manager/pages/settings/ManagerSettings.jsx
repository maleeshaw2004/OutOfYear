import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { useManagerData } from "../../context/ManagerContext";
import { Action, Avatar, Card, Field, HelpPanel, Page } from "../../components/ManagerUI";

export default function ManagerSettings() {
  const { data, update } = useManagerData();
  const [settings, setSettings] = useState(data.settings);
  const [saved, setSaved] = useState(false);
  const set = key => value => { setSaved(false); setSettings(current => ({ ...current, [key]: value })); };
  function save(event) { event.preventDefault(); update("settings", () => settings); setSaved(true); }
  return <Page title="Settings" subtitle="Keep your details and alerts up to date">
    <form onSubmit={save} className="fx-grid detail"><Card title="Your profile"><div className="fx-person fx-profile-heading"><Avatar name={settings.name || "Manager"}/><div><strong>{settings.name || "Manager"}</strong><small>Property Manager</small></div></div><div className="fx-form-grid"><Field label="Full name" value={settings.name} onChange={set("name")} required/><Field label="Email address" type="email" value={settings.email} onChange={set("email")} required/><Field label="Phone number" type="tel" value={settings.phone} onChange={set("phone")}/></div></Card><div className="fx-stack"><Card title="Alert preferences"><p className="fx-muted">Choose how you want to hear about repairs and notices.</p><label className="fx-settings-choice"><input type="checkbox" checked={settings.siteAlerts} onChange={event => set("siteAlerts")(event.target.checked)}/><span><strong>Show alerts in Fixora</strong><small>See updates on the Notifications page.</small></span></label><label className="fx-settings-choice"><input type="checkbox" checked={settings.emailAlerts} onChange={event => set("emailAlerts")(event.target.checked)}/><span><strong>Email alerts</strong><small>Preference is saved locally while the backend is off.</small></span></label></Card><HelpPanel title="Account security" icon={ShieldCheck}>Password and sign-in settings will become available when the backend is connected.</HelpPanel><div className="fx-form-actions">{saved && <span className="fx-text-green" role="status">Changes saved</span>}<Action type="submit">Save Changes</Action></div></div></form>
  </Page>;
}
