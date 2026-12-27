import { useState } from "react";
import api from "../../../lib/api";
import { useManagerList } from "../../manager/hooks/useManagerList";
import { ResidentLoad } from "../ResidentShared";

const path = "/resident/profile/preferences";
const loadPreferences = () => api.get(path).then(r => [r.data]);
const loadSupport = () => api.get("/resident/support").then(r => r.data);

export default function ResidentPreferences() {
  const preferences = useManagerList(loadPreferences, "Could not load preferences.");
  const contacts = useManagerList(loadSupport, "Could not load support contacts.");
  return <>
    <details><summary>Language and notifications</summary>
      <ResidentLoad source={preferences} empty="Preferences unavailable."><PreferenceForm initial={preferences.items[0]} /></ResidentLoad>
    </details>
    <details><summary>Help and support</summary>
      <ResidentLoad source={contacts} empty="No property manager contact has been assigned.">
        <ul className="rp-surface-list">{contacts.items.map((contact, index) => <li key={index}>
          <strong>{contact.property} · {contact.manager}</strong><p>{contact.email}</p><p>{contact.phone}</p>
        </li>)}</ul>
      </ResidentLoad>
    </details>
  </>;
}

function PreferenceForm({ initial }) {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setBusy(true); setSaved(false); setError("");
    try { const { data } = await api.put(path, value); setValue(data); setSaved(true); }
    catch (failure) { setError(failure.response?.data?.message || "Could not save preferences."); }
    finally { setBusy(false); }
  }
  return <form onSubmit={submit}><fieldset className="rp-form rp-password-form" disabled={busy}>
    <label>Preferred language<select value={value.language} onChange={e => { setSaved(false); setValue({ ...value, language: e.target.value }); }}>
      <option value="en">English</option><option value="si">Sinhala</option><option value="ta">Tamil</option>
    </select></label>
    <small>This saves your preference. The interface is currently in English.</small>
    {[["ticketAlerts","Ticket updates"],["noticeAlerts","Property notice alerts"]].map(([key,label]) => <label key={key}>
      <span><input style={{ width: "auto" }} type="checkbox" checked={value[key]} onChange={e => { setSaved(false); setValue({ ...value, [key]: e.target.checked }); }} /> {label}</span>
    </label>)}
    {error && <p role="alert">{error}</p>}{saved && <p role="status">Preferences saved.</p>}
    <button className="rp-primary">Save preferences</button>
  </fieldset></form>;
}
