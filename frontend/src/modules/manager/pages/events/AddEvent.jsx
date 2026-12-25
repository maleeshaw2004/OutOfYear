import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useManagerData } from "../../context/ManagerContext";
import { Card, Field, Page } from "../../components/ManagerUI";

export default function AddEvent() {
  const { data, update } = useManagerData(); const navigate = useNavigate(); const [form, setForm] = useState({ type: "", title: "", description: "", area: "", start: "", end: "" }); const set = key => value => setForm(current => ({ ...current, [key]: value }));
  function save(event) { event.preventDefault(); if (new Date(form.end) < new Date(form.start)) return window.alert("End must be after start."); update("events", items => [...items, { ...form, id: Date.now(), status: new Date(form.start) > new Date() ? "Upcoming" : "Active" }]); navigate("/manager/events"); }
  return <Page title="Create New Event" subtitle="Notify residents about maintenance or announcements"><Card title="Event Details" className="fx-narrow"><form onSubmit={save}><Field label="Event Type" value={form.type} onChange={set("type")} options={["Water Cut", "Power Cut", "Maintenance", "Festival", "General"]} required/><Field label="Title" value={form.title} onChange={set("title")} required/><Field label="Description" type="textarea" value={form.description} onChange={set("description")}/><Field label="Affected Area" value={form.area} onChange={set("area")} options={["Whole Apartment", ...data.blocks.map(b => b.name)]} required/><div className="fx-form-grid"><Field label="Start" type="datetime-local" value={form.start} onChange={set("start")} required/><Field label="End" type="datetime-local" value={form.end} onChange={set("end")} required/></div><div className="fx-form-actions"><Link className="fx-button secondary" to="/manager/events">Cancel</Link><button className="fx-button">Publish Now</button></div></form></Card></Page>;
}
