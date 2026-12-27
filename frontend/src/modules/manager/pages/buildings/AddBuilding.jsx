import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Card, Field, Page } from "../../components/ManagerUI";
import { useManagerList } from "../../hooks/useManagerList";
import { createBuilding, listBuildingRows } from "../../services/buildingService";

export default function AddBuilding() {
  const navigate = useNavigate();
  const { items, loading, error: loadError, refresh } = useManagerList(listBuildingRows, "Could not load properties.");
  const properties = new Map(items.map(row => [String(row.propertyId), row.property]));
  const [form, setForm] = useState({ propertyId: "", name: "", code: "", floors: "1", rooms: "0", notes: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = key => value => setForm(current => ({ ...current, [key]: value }));

  async function save(event) {
    event.preventDefault();
    const floors = Number(form.floors);
    const rooms = Number(form.rooms);
    if (!Number.isInteger(floors) || floors < 1 || floors > 50
        || !Number.isInteger(rooms) || rooms < 0 || rooms > Math.min(500, floors * 99)) {
      setError("Choose 1 to 50 floors and 0 to 500 rooms, with at most 99 rooms per floor.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const { data } = await createBuilding({ ...form, propertyId: Number(form.propertyId), floors, rooms });
      navigate("/manager/buildings?block=" + data.id);
    } catch (failure) {
      setError(failure.response?.data?.message || "Could not save the block.");
    } finally {
      setSaving(false);
    }
  }

  return <Page title="Add Block" subtitle="Register a building in a property you manage">
    <div className="fx-grid detail">
      <Card title="Block Details">
        {loading && <p role="status">Loading properties…</p>}
        {loadError && <p role="alert">{loadError} <button onClick={refresh}>Retry</button></p>}
        {!loading && !loadError && !properties.size && <p>No properties are assigned to you.</p>}
        {error && <p role="alert">{error}</p>}
        <form onSubmit={save}>
          <label className="fx-field"><span>Property *</span>
            <select required value={form.propertyId} onChange={event => set("propertyId")(event.target.value)}>
              <option value="">Select a property</option>
              {[...properties].map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          <div className="fx-form-grid">
            <Field label="Block Name / Number" value={form.name} onChange={set("name")} required />
            <Field label="Block Code" value={form.code} onChange={set("code")} />
            <label className="fx-field"><span>Number of Floors *</span>
              <input type="number" min="1" max="50" step="1" required value={form.floors}
                onChange={event => set("floors")(event.target.value)} />
            </label>
            <label className="fx-field"><span>Total Starter Rooms</span>
              <input type="number" min="0" max="500" step="1" value={form.rooms}
                onChange={event => set("rooms")(event.target.value)} />
            </label>
          </div>
          <Field label="Block Notes" type="textarea" value={form.notes} onChange={set("notes")} />
          <div className="fx-form-actions">
            <Link className="fx-button secondary" to="/manager/buildings">Back</Link>
            <button className="fx-button" disabled={saving || !form.propertyId}>{saving ? "Saving…" : "Save Block"}</button>
          </div>
        </form>
      </Card>
      <Card title="Block Registration">
        <p>Property</p><strong>{properties.get(form.propertyId) || "Select a property"}</strong>
        <p>New block</p><strong>{form.name.trim() || "Enter a block name"}</strong>
        <p>Starter rooms are spread across the floors. You can add more in Manage Rooms.</p>
      </Card>
    </div>
  </Page>;
}
