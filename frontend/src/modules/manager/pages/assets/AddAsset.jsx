import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useManagerList } from "../../hooks/useManagerList";
import { createAsset, listAssetBuildings } from "../../services/assetService";
import { Action, Card, Field, HelpPanel, ImageUpload, Page } from "../../components/ManagerUI";

export default function AddAsset() {
  const { items: buildings, loading, error: buildingError, refresh } = useManagerList(listAssetBuildings, "Could not load buildings.");
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", type: "", buildingId: "", location: "", serial: "", manufacturer: "", model: "", purchased: "", warrantyExpiry: "", condition: "Good", frequency: "", notes: "", photo: "" });
  const set = key => value => setForm(current => ({ ...current, [key]: value }));
  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await createAsset({
        ...form,
        buildingId: Number(form.buildingId),
        purchased: form.purchased || null,
        warrantyExpiry: form.warrantyExpiry || null,
      });
      navigate("/manager/assets");
    } catch (failure) {
      setError(failure.response?.data?.message || "Could not save the asset.");
    } finally {
      setSaving(false);
    }
  }
  return <Page title="Add New Asset" subtitle="Record equipment so staff can find and recognize it"><div className="fx-grid detail"><Card title="Equipment details">
    {loading && <p role="status">Loading buildings…</p>}
    {buildingError && <p role="alert">{buildingError} <button onClick={refresh}>Retry</button></p>}
    {!loading && !buildingError && !buildings.length && <p>No buildings are registered for your properties.</p>}
    {error && <p role="alert">{error}</p>}
    <form onSubmit={save}><div className="fx-form-grid"><Field label="Equipment name" value={form.name} onChange={set("name")} placeholder="e.g. Water pump" required/><Field label="Category" value={form.type} onChange={set("type")} options={["AC", "Lift", "Pump", "Electronics", "Plumbing", "Other"]} required/><label className="fx-field"><span>Building *</span>
      <select value={form.buildingId} onChange={event => set("buildingId")(event.target.value)} required>
        <option value="">Choose a building</option>
        {buildings.map(building => <option key={building.id} value={building.id}>{building.property} · {building.name}</option>)}
      </select>
    </label><Field label="Where is it?" value={form.location} onChange={set("location")} placeholder="e.g. Rooftop or Room 205" required/><Field label="Serial number" value={form.serial} onChange={set("serial")}/><Field label="Manufacturer" value={form.manufacturer} onChange={set("manufacturer")}/><Field label="Model" value={form.model} onChange={set("model")}/><Field label="Purchase date" type="date" value={form.purchased} onChange={set("purchased")}/><Field label="Warranty ends" type="date" value={form.warrantyExpiry} onChange={set("warrantyExpiry")}/><Field label="Condition" value={form.condition} onChange={set("condition")} options={["Good", "Needs service", "Out of service"]}/><Field label="Maintenance frequency" value={form.frequency} onChange={set("frequency")} placeholder="e.g. Every 6 months"/></div><Field label="Notes" type="textarea" value={form.notes} onChange={set("notes")} placeholder="Specifications or installation notes"/><div className="fx-form-actions"><Action to="/manager/assets" variant="secondary">Cancel</Action><Action type="submit" disabled={saving || !form.buildingId}>{saving ? "Saving…" : "Save Asset"}</Action></div></form></Card><div className="fx-stack"><Card title="Equipment photo"><ImageUpload label="Equipment photo" value={form.photo} onChange={set("photo")}/></Card><HelpPanel title="A photo helps people find it">Show the whole item and its surroundings. The preview updates as soon as you choose a photo.</HelpPanel></div></div></Page>;
}
