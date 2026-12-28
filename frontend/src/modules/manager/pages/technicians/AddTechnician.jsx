import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Badge, Card, Field, Page } from "../../components/ManagerUI";
import { useManagerList } from "../../hooks/useManagerList";
import { createTechnician, listTechnicianProperties } from "../../services/technicianDirectoryService";

const skills = ["HVAC", "Plumbing", "Electrical", "Carpentry", "General"];

export default function AddTechnician() {
  const navigate = useNavigate();
  const { items: properties, loading, error: propertyError, refresh } =
    useManagerList(listTechnicianProperties, "Could not load properties.");
  const [form, setForm] = useState({
    firstName: "", lastName: "", nic: "", email: "", phone: "", username: "", password: "",
    propertyId: "", qualification: "", experienceYears: "0", skills: [], available: true,
  });
  const [certificate, setCertificate] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = key => value => setForm(current => ({ ...current, [key]: value }));
  const name = [form.firstName, form.lastName].filter(Boolean).join(" ");
  const property = properties.find(item => String(item.id) === form.propertyId);

  async function save(event) {
    event.preventDefault();
    if (!form.skills.length) {
      setError("Choose at least one skill.");
      return;
    }
    if (!certificate || certificate.size > 5 * 1024 * 1024) {
      setError("Choose a qualification document no larger than 5 MB.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await createTechnician(form, certificate);
      navigate("/manager/technicians");
    } catch (failure) {
      setError(failure.response?.data?.message || "Could not create the technician.");
    } finally {
      setSaving(false);
    }
  }

  return <Page title="Add New Technician" subtitle="Create an account and send a property assignment">
    <div className="fx-grid detail">
      <Card title="Technician Details">
        {loading && <p role="status">Loading properties…</p>}
        {propertyError && <p role="alert">{propertyError} <button onClick={refresh}>Retry</button></p>}
        {!loading && !propertyError && !properties.length && <p>No managed properties are available.</p>}
        {error && <p role="alert">{error}</p>}
        <form onSubmit={save}>
          <div className="fx-form-grid">
            <Field label="First Name" value={form.firstName} onChange={set("firstName")} required />
            <Field label="Last Name" value={form.lastName} onChange={set("lastName")} required />
            <Field label="NIC Number" value={form.nic} onChange={set("nic")}
              pattern="([0-9]{12}|[0-9]{9}[VvXx])" placeholder="12 digits or 9 digits followed by V or X" required />
            <Field label="Phone Number" type="tel" value={form.phone} onChange={set("phone")}
              placeholder="077 123 4567 or +94 77 123 4567" required />
            <Field label="Email Address" type="email" value={form.email} onChange={set("email")} required />
            <Field label="Username" value={form.username} onChange={set("username")} required />
            <label className="fx-field"><span>Initial Password *</span>
              <input type="password" autoComplete="new-password" minLength={8} value={form.password}
                onChange={event => set("password")(event.target.value)} required />
            </label>
            <label className="fx-field"><span>Property *</span>
              <select value={form.propertyId} onChange={event => set("propertyId")(event.target.value)} required>
                <option value="">Choose a property</option>
                {properties.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            <Field label="Qualification" value={form.qualification} onChange={set("qualification")} required />
            <label className="fx-field"><span>Years of Experience *</span>
              <input type="number" min={0} max={60} value={form.experienceYears}
                onChange={event => set("experienceYears")(event.target.value)} required />
            </label>
            <label className="fx-field"><span>Qualification Document (PDF, JPG or PNG) *</span>
              <input type="file" accept=".pdf,.jpg,.jpeg,.png"
                onChange={event => setCertificate(event.target.files[0] || null)} required />
            </label>
          </div>
          <h3>Skills &amp; Availability</h3>
          <div className="fx-choice-row">{skills.map(skill => <label className="fx-check" key={skill}>
            <input type="checkbox" checked={form.skills.includes(skill)} onChange={event =>
              set("skills")(event.target.checked ? [...form.skills, skill] : form.skills.filter(item => item !== skill))
            } /> {skill}
          </label>)}</div>
          <label className="fx-check">
            <input type="checkbox" checked={form.available} onChange={event => set("available")(event.target.checked)} />
            Available for work after acceptance
          </label>
          <div className="fx-form-actions">
            <Link className="fx-button secondary" to="/manager/technicians">Cancel</Link>
            <button className="fx-button" disabled={saving || !property}>{saving ? "Saving…" : "Create Technician"}</button>
          </div>
        </form>
      </Card>
      <Card title="Technician preview">
        <div className="fx-preview">
          <h3>{name || "New technician"}</h3>
          <p>{form.email || "Email address"}</p>
          <p>{property?.name || "Select a property"}</p>
          <div className="fx-skills">{form.skills.map(skill => <Badge key={skill} tone="blue">{skill}</Badge>)}</div>
          <p>The property assignment stays pending until the technician accepts it.</p>
        </div>
      </Card>
    </div>
  </Page>;
}
