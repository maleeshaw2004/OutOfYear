import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useManagerData } from "../../context/ManagerContext";
import { Card, Field, Page } from "../../components/ManagerUI";

export default function AddResident() {
  const { data, update } = useManagerData(); const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", nic: "", email: "", phone: "", block: "", floor: "", room: "", moveIn: "" });
  const set = key => value => setForm(current => ({ ...current, [key]: value }));
  function save(event) { event.preventDefault(); update("residents", items => [...items, { ...form, id: `RES-${String(Date.now()).slice(-6)}`, status: "Pending", room: `R${form.room}` }]); navigate("/manager/residents"); }
  return <Page title="Add New Resident" subtitle="Create resident details for a specific room"><div className="fx-info">Resident details are saved in this browser for frontend development.</div><div className="fx-grid detail"><Card title="Room Assignment & Resident Details"><form onSubmit={save}><div className="fx-form-grid"><Field label="Block" value={form.block} onChange={set("block")} options={data.blocks.map(b => b.name)} required/><Field label="Floor" value={form.floor} onChange={set("floor")} options={["Floor 1", "Floor 2", "Floor 3", "Floor 4"]} required/><Field label="Room" value={form.room} onChange={set("room")} placeholder="e.g. 203" required/><Field label="Move-in Date" type="date" value={form.moveIn} onChange={set("moveIn")}/><Field label="Full Name" value={form.name} onChange={set("name")} required/><Field label="NIC Number" value={form.nic} onChange={set("nic")} required/><Field label="Email Address" type="email" value={form.email} onChange={set("email")} required/><Field label="Phone Number" type="tel" value={form.phone} onChange={set("phone")} required/></div><div className="fx-form-actions"><Link className="fx-button secondary" to="/manager/residents">Cancel</Link><button className="fx-button">Create Resident</button></div></form></Card><Card title="Resident preview"><div className="fx-preview"><strong>Fixora</strong><h3>Welcome to Fixora</h3><p>Hello {form.name || "Resident"},</p><p>Your account is being prepared for {form.block || "your block"}, room {form.room || "—"}.</p><p><b>Email:</b> {form.email || "—"}</p></div></Card></div></Page>;
}
