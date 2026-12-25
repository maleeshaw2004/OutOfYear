import { useState } from "react";
import { Building2, DoorOpen, Plus, UsersRound } from "lucide-react";
import { useManagerData } from "../../context/ManagerContext";
import { Action, Badge, Card, EmptyState, Field, HelpPanel, Page } from "../../components/ManagerUI";

export default function ManageBuildings() {
  const { data, update } = useManagerData();
  const [selected, setSelected] = useState(data.blocks[0]?.id);
  const [floor, setFloor] = useState(1);
  const [addingRoom, setAddingRoom] = useState(false);
  const [roomNumber, setRoomNumber] = useState("");
  const [selectedRoom, setSelectedRoom] = useState(null);
  const block = data.blocks.find(item => item.id === selected);
  const rooms = block ? [...Array.from({ length: Math.ceil(block.rooms / block.floors) }, (_, index) => `${floor * 100 + index + 1}`), ...(block.extraRooms || []).filter(number => Number(number[0]) === floor)] : [];
  const roomResident = number => data.residents.find(item => item.block === block?.name && item.room.replace(/^R/, "") === number && item.status === "Active");
  const roomTickets = number => data.tickets.filter(ticket => ticket.location.includes(number) && !["Closed", "Resolved"].includes(ticket.status));
  function addRoom(event) { event.preventDefault(); const number = roomNumber.trim(); if (!number || rooms.includes(number) || Number(number[0]) !== floor) return; update("blocks", items => items.map(item => item.id === selected ? { ...item, extraRooms: [...(item.extraRooms || []), number] } : item)); setRoomNumber(""); setAddingRoom(false); }

  return <Page title="Buildings & Rooms" subtitle="Find a building, choose a floor, then inspect a room" action={<Action to="/manager/buildings/new" icon={Plus}>Add Block</Action>}>
    <HelpPanel title="Find a room in three steps">Select a building, choose its floor, then select a room to see its resident and open repairs.</HelpPanel>
    <div className="fx-grid four">{data.blocks.map(item => <button key={item.id} className={`fx-block-card ${selected === item.id ? "selected" : ""}`} onClick={() => { setSelected(item.id); setFloor(1); setSelectedRoom(null); }} aria-pressed={selected === item.id}><h2>{item.name}</h2><p><Building2 size={17}/> {item.floors} floors</p><p><DoorOpen size={17}/> {item.rooms + (item.extraRooms?.length || 0)} rooms</p><p><UsersRound size={17}/> {data.residents.filter(resident => resident.block === item.name && resident.status === "Active").length} active residents</p><Badge tone="red">{data.tickets.filter(ticket => ticket.block === item.name && !["Closed", "Resolved"].includes(ticket.status)).length} open repairs</Badge></button>)}</div>
    {block && <div className="fx-grid detail"><Card title={`${block.name} rooms`} action={<Action variant="subtle" icon={Plus} onClick={() => setAddingRoom(true)}>Add Room</Action>}>
      <div className="fx-tabs" role="tablist" aria-label="Floors">{Array.from({ length: block.floors }, (_, i) => i + 1).map(number => <button role="tab" aria-selected={floor === number} className={floor === number ? "active" : ""} key={number} onClick={() => { setFloor(number); setSelectedRoom(null); }}>Floor {number}</button>)}</div>
      {addingRoom && <form className="fx-inline-form" onSubmit={addRoom}><Field label={`New room number on floor ${floor}`} value={roomNumber} onChange={setRoomNumber} required placeholder={`e.g. ${floor}09`} pattern={`^${floor}[0-9]{2,}$`}/><Action type="submit">Save Room</Action><Action variant="secondary" onClick={() => setAddingRoom(false)}>Cancel</Action></form>}
      <div className="fx-room-grid">{rooms.map(number => { const resident = roomResident(number); const open = roomTickets(number).length; return <button type="button" className={`fx-room ${selectedRoom === number ? "selected" : ""}`} key={number} onClick={() => setSelectedRoom(number)} aria-pressed={selectedRoom === number}><DoorOpen size={21}/><h3>Room {number}</h3><strong className={resident ? "fx-text-green" : "fx-text-gray"}>{resident ? "Occupied" : "Vacant"}</strong><p>{resident?.name || "Ready for a resident"}</p><small>{open} open {open === 1 ? "repair" : "repairs"}</small></button>; })}</div>
    </Card><Card title={selectedRoom ? `Room ${selectedRoom}` : "Room details"}>{selectedRoom ? <><div className="fx-room-detail"><DoorOpen size={38}/><h3>{roomResident(selectedRoom) ? "Occupied room" : "Vacant room"}</h3><p>{roomResident(selectedRoom)?.name || "No resident is assigned to this room."}</p></div><hr/><h3>Open repairs</h3>{roomTickets(selectedRoom).length ? roomTickets(selectedRoom).map(ticket => <div className="fx-calendar-job" key={ticket.id}><strong>{ticket.title}</strong><small>Ticket #{ticket.id}</small><Badge>{ticket.status}</Badge><Action to={`/manager/tickets/${ticket.id}`} variant="secondary">View ticket</Action></div>) : <p className="fx-muted">No open repairs for this room.</p>}</> : <EmptyState title="Choose a room" description="Select a room on the left to see who lives there and what needs attention."/>}</Card></div>}
  </Page>;
}
