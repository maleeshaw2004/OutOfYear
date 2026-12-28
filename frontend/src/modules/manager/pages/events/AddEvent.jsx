import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Card, Field, Page } from "../../components/ManagerUI";
import { useManagerList } from "../../hooks/useManagerList";
import { eventTypes, listEventAreas, publishEvent } from "../../services/eventService";

export default function AddEvent() {
  const navigate = useNavigate();
  const { items: areas, loading, error: areasError, refresh } = useManagerList(listEventAreas, "Could not load properties.");
  const [form, setForm] = useState({ propertyId: "", buildingId: "", type: "", title: "", description: "", start: "", end: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const properties = new Map(areas.map(area => [String(area.propertyId), area.property]));
  const buildings = areas.filter(area => String(area.propertyId) === form.propertyId && area.buildingId);
  const set = key => value => setForm(current => ({ ...current, [key]: value }));

  async function save(event) {
    event.preventDefault();
    if (form.end <= form.start) {
      setError("End must be after start.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await publishEvent({
        ...form,
        propertyId: Number(form.propertyId),
        buildingId: form.buildingId ? Number(form.buildingId) : null,
      });
      navigate("/manager/events");
    } catch (failure) {
      setError(failure.response?.data?.message || "Could not publish the event.");
    } finally {
      setSaving(false);
    }
  }

  return <Page title="Create New Event" subtitle="Publish a maintenance notice or property announcement">
    <Card title="Event Details" className="fx-narrow">
      {loading && <p role="status">Loading properties…</p>}
      {areasError && <p role="alert">{areasError} <button onClick={refresh}>Retry</button></p>}
      {!loading && !areasError && !properties.size && <p>No properties are assigned to you.</p>}
      {error && <p role="alert">{error}</p>}
      <form onSubmit={save}>
        <Field label="Event Type" value={form.type} onChange={set("type")} options={eventTypes} required />
        <Field label="Title" value={form.title} onChange={set("title")} required />
        <Field label="Description" type="textarea" value={form.description} onChange={set("description")} />
        <label className="fx-field"><span>Property *</span>
          <select value={form.propertyId} required onChange={event => {
            setForm(current => ({ ...current, propertyId: event.target.value, buildingId: "" }));
          }}>
            <option value="">Select a property</option>
            {[...properties].map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <label className="fx-field"><span>Affected Area</span>
          <select value={form.buildingId} onChange={event => set("buildingId")(event.target.value)} disabled={!form.propertyId}>
            <option value="">Whole property</option>
            {buildings.map(area => <option key={area.buildingId} value={area.buildingId}>{area.building}</option>)}
          </select>
        </label>
        <div className="fx-form-grid">
          <Field label="Start (Sri Lanka time)" type="datetime-local" value={form.start} onChange={set("start")} required />
          <Field label="End (Sri Lanka time)" type="datetime-local" value={form.end} onChange={set("end")} required />
        </div>
        <div className="fx-form-actions">
          <Link className="fx-button secondary" to="/manager/events">Cancel</Link>
          <button className="fx-button" disabled={saving || !form.propertyId}>{saving ? "Publishing…" : "Publish Event"}</button>
        </div>
      </form>
    </Card>
  </Page>;
}
