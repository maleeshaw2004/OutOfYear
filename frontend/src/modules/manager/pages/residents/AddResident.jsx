import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Card, Field, Page } from "../../components/ManagerUI";
import { useManagerList } from "../../hooks/useManagerList";
import { createResident, listRooms } from "../../services/residentDirectoryService";

const colomboDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Colombo", year: "numeric", month: "2-digit", day: "2-digit",
});

export default function AddResident() {
  const navigate = useNavigate();
  const { items: rooms, loading, error: roomError, refresh } = useManagerList(listRooms, "Could not load rooms.");
  const [building, setBuilding] = useState("");
  const [floor, setFloor] = useState("");
  const [unit, setUnit] = useState("");
  const [form, setForm] = useState({
    firstName: "", lastName: "", username: "", email: "", phone: "", nic: "", password: "", moveInDate: "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const buildings = new Map(rooms.map(r => [String(r.buildingId), r.propertyName + " · " + r.buildingName]));
  const floors = new Map(rooms.filter(r => String(r.buildingId) === building).map(r => [String(r.floorId), r.floorName]));
  const availableRooms = rooms.filter(r => String(r.floorId) === floor);
  const selectedRoom = availableRooms.find(r => String(r.unitId) === unit);
  const set = key => value => setForm(current => ({ ...current, [key]: value }));

  async function save(event) {
    event.preventDefault();
    if (!selectedRoom) return;
    setSaving(true);
    setError("");
    try {
      await createResident({ ...form, moveInDate: form.moveInDate || null, unitId: selectedRoom.unitId });
      navigate("/manager/residents");
    } catch (failure) {
      setError(failure.response?.data?.message || "Could not create the resident.");
    } finally {
      setSaving(false);
    }
  }

  return <Page title="Add New Resident" subtitle="Reserve a room and create an account for approval">
    <div className="fx-grid detail">
      <Card title="Room Assignment & Resident Details">
        {loading && <p role="status">Loading available rooms…</p>}
        {roomError && <p role="alert">{roomError} <button onClick={refresh}>Retry</button></p>}
        {!loading && !roomError && !rooms.length && <p>No available rooms. Check room availability in Units.</p>}
        {error && <p role="alert">{error}</p>}
        <form onSubmit={save}>
          <div className="fx-form-grid">
            <Select label="Block" value={building} options={buildings} onChange={value => {
              setBuilding(value); setFloor(""); setUnit("");
            }} />
            <Select label="Floor" value={floor} options={floors} onChange={value => {
              setFloor(value); setUnit("");
            }} />
            <Select label="Room" value={unit} options={new Map(availableRooms.map(r => [String(r.unitId), r.unitNumber]))} onChange={setUnit} />
            <label className="fx-field"><span>Move-in Date</span>
              <input type="date" value={form.moveInDate} min={colomboDate.format(new Date())}
                onChange={event => set("moveInDate")(event.target.value)} />
            </label>
            <Field label="First Name" value={form.firstName} onChange={set("firstName")} required />
            <Field label="Last Name" value={form.lastName} onChange={set("lastName")} required />
            <Field label="NIC Number" value={form.nic} onChange={set("nic")}
              pattern="([0-9]{12}|[0-9]{9}[VvXx])" placeholder="12 digits or 9 digits followed by V or X" required />
            <Field label="Phone Number" type="tel" value={form.phone} onChange={set("phone")} placeholder="077 123 4567 or +94 77 123 4567" required />
            <Field label="Email Address" type="email" value={form.email} onChange={set("email")} required />
            <Field label="Username" value={form.username} onChange={set("username")} required />
            <label className="fx-field"><span>Initial Password *</span>
              <input type="password" autoComplete="new-password" minLength={8} value={form.password}
                onChange={event => set("password")(event.target.value)} required />
            </label>
          </div>
          <div className="fx-form-actions">
            <Link className="fx-button secondary" to="/manager/residents">Cancel</Link>
            <button className="fx-button" disabled={saving || !selectedRoom}>{saving ? "Saving…" : "Create Resident"}</button>
          </div>
        </form>
      </Card>
      <Card title="Resident preview">
        <div className="fx-preview">
          <strong>{[form.firstName, form.lastName].filter(Boolean).join(" ") || "New resident"}</strong>
          <p>{selectedRoom ? buildings.get(building) + " · Room " + selectedRoom.unitNumber : "Select a room"}</p>
          <p>{form.email || "Email not entered"}</p>
          <p>The resident can sign in after approval.</p>
        </div>
      </Card>
    </div>
  </Page>;
}

function Select({ label, value, options, onChange }) {
  return <label className="fx-field"><span>{label} *</span>
    <select value={value} required disabled={!options.size} onChange={event => onChange(event.target.value)}>
      <option value="">Select {label.toLowerCase()}</option>
      {[...options].map(([id, name]) => <option key={id} value={id}>{name}</option>)}
    </select>
  </label>;
}
