import { useCallback, useState } from "react";
import { useManagerList } from "../../hooks/useManagerList";
import { listAssetServices, logAssetService } from "../../services/assetService";

export default function AssetServiceHistory({ assetId, onSaved }) {
  const load = useCallback(() => listAssetServices(assetId), [assetId]);
  const history = useManagerList(load, "Could not load service history.");
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo" }).format(new Date());
  const [date, setDate] = useState(today);
  const [nextDate, setNextDate] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save(event) {
    event.preventDefault();
    setError("");
    if (!notes.trim()) {
      setError("Enter the work done.");
      return;
    }
    setSaving(true);
    try {
      await logAssetService(assetId, { servicedOn: date, notes: notes.trim(), nextServiceOn: nextDate || null });
      setNotes("");
      setNextDate("");
      history.refresh();
      onSaved();
    } catch (failure) {
      setError(failure.response?.data?.message || "Could not save the service.");
    } finally {
      setSaving(false);
    }
  }

  return <section className="fx-stack">
    <h3>Service history</h3>
    {history.loading ? <p role="status">Loading service history…</p>
      : history.error ? <p role="alert">{history.error} <button type="button" onClick={history.refresh}>Retry</button></p>
      : history.items.length ? <ul>{history.items.map(entry => <li key={entry.id}>
        <strong>{entry.servicedOn}</strong> · {entry.notes || "No work details recorded."}
        {entry.nextServiceOn && <div>Next service {entry.nextServiceOn}</div>}
      </li>)}</ul> : <p>No services recorded yet.</p>}
    <form className="fx-stack" onSubmit={save}>
      <h3>Log service</h3>
      <div className="fx-detail-grid">
        <label>Service date <input type="date" required max={today} value={date} onChange={event => setDate(event.target.value)} /></label>
        <label>Next service date <input type="date" min={date} value={nextDate} onChange={event => setNextDate(event.target.value)} /></label>
      </div>
      <label>Work done <textarea required maxLength={1000} value={notes} onChange={event => setNotes(event.target.value)} /></label>
      {error && <p role="alert">{error}</p>}
      <button className="fx-button" disabled={saving}>{saving ? "Saving…" : "Save service"}</button>
    </form>
  </section>;
}
