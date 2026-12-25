import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useManagerData } from "../../context/ManagerContext";
import { Card, Field, Page } from "../../components/ManagerUI";

export default function AddBuilding() {
  const { update } = useManagerData(); const navigate = useNavigate(); const [name, setName] = useState(""); const [floors, setFloors] = useState(1); const [rooms, setRooms] = useState(0); const [code, setCode] = useState(""); const [notes, setNotes] = useState("");
  function save(event) { event.preventDefault(); update("blocks", items => [...items, { id: Date.now(), name, floors: Number(floors), rooms: Number(rooms), code, notes }]); navigate("/manager/buildings"); }
  return <Page title="Add Block" subtitle="Register a building in your property"><div className="fx-grid detail"><Card title="Block Details"><form onSubmit={save}><div className="fx-form-grid"><Field label="Block Name / Number" value={name} onChange={setName} required/><Field label="Block Code" value={code} onChange={setCode}/><Field label="Number of Floors" type="number" value={floors} onChange={setFloors} required/><Field label="Number of Rooms" type="number" value={rooms} onChange={setRooms}/></div><Field label="Block Notes" type="textarea" value={notes} onChange={setNotes}/><div className="fx-form-actions"><Link className="fx-button secondary" to="/manager/buildings">Back</Link><button className="fx-button">Save Block</button></div></form></Card><Card title="Block Registration"><p>Property</p><strong>Sample Hostel</strong><p>New block</p><strong>{name || "Enter a block name"}</strong><p>Next step</p><strong>Add rooms to this block</strong></Card></div></Page>;
}
