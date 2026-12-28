import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Building2, DoorOpen, Plus, UsersRound } from "lucide-react";
import { useManagerList } from "../../hooks/useManagerList";
import { Action, Badge, Card, EmptyState, Page } from "../../components/ManagerUI";
import { groupBuildings, listBuildingRows } from "../../services/buildingService";
import ManageUnits from "./ManageUnits";

export default function ManageBuildings() {
  const [params] = useSearchParams();
  if (params.get("view") === "rooms") return <Page title="Buildings & Rooms" subtitle="Manage rooms in your assigned properties"
    action={<Action to="/manager/buildings" variant="secondary">Back to buildings</Action>}>
    <ManageUnits key={params.get("floor")} initialFloor={params.get("floor") || ""} />
  </Page>;
  return <BuildingsOverview key={params.get("block")} initialBlock={params.get("block")} />;
}

function BuildingsOverview({ initialBlock }) {
  const { items, loading, error, refresh } = useManagerList(listBuildingRows, "Could not load buildings.");
  const [buildingId, setBuildingId] = useState(Number(initialBlock));
  const [floorId, setFloorId] = useState(null);
  const [roomId, setRoomId] = useState(null);
  const buildings = groupBuildings(items);
  const building = buildings.find(item => item.id === buildingId) || buildings[0];
  const floors = building ? [...building.floors.values()] : [];
  const floor = floors.find(item => item.id === floorId) || floors[0];
  const room = floor?.rooms.find(item => item.roomId === roomId);

  return <Page title="Buildings & Rooms" subtitle="View floors, room availability, and current maintenance"
    action={<div className="fx-actions">
      <Action to="/manager/buildings?view=rooms" variant="secondary">Manage Rooms</Action>
      <Action to="/manager/buildings/new" icon={Plus}>Add Block</Action>
    </div>}>
    {loading && <p role="status">Loading buildings…</p>}
    {error && <p role="alert">{error} <button onClick={refresh}>Retry</button></p>}
    {!loading && !error && !buildings.length && <Card><EmptyState title="No buildings yet"
      description="Add a block to register floors and rooms at one of your properties." /></Card>}
    <div className="fx-grid four">{buildings.map(item => {
      const rooms = [...item.floors.values()].flatMap(itemFloor => itemFloor.rooms);
      const residents = new Set(rooms.filter(r => r.roomStatus === "Occupied").map(r => r.residentId));
      const open = rooms.reduce((total, r) => total + r.openTickets, 0);
      return <button type="button" key={item.id} className={"fx-block-card" + (building?.id === item.id ? " selected" : "")}
        onClick={() => { setBuildingId(item.id); setFloorId(null); setRoomId(null); }}
        aria-pressed={building?.id === item.id}>
        <h2>{item.name}</h2><small>{item.property}{item.code && " · " + item.code}</small>
        <p><Building2 size={17} /> {item.floors.size} floors</p>
        <p><DoorOpen size={17} /> {rooms.length} rooms</p>
        <p><UsersRound size={17} /> {residents.size} residents</p>
        <Badge tone={open ? "red" : "green"}>{open} open tickets</Badge>
      </button>;
    })}</div>
    {building && <div className="fx-grid detail">
      <Card title={building.name + " · Floors & Rooms"} action={floor && <Action
        to={"/manager/buildings?view=rooms&floor=" + floor.id} variant="secondary" icon={Plus}>Add Room</Action>}>
        {building.notes && <p>{building.notes}</p>}
        <div className="fx-tabs" aria-label="Floors">{floors.map(item => <button type="button"
          className={item.id === floor?.id ? "active" : ""} key={item.id} aria-pressed={item.id === floor?.id}
          onClick={() => { setFloorId(item.id); setRoomId(null); }}>{item.name}</button>)}</div>
        {!floor || !floor.rooms.length ? <p>No rooms on this floor yet.</p>
          : <div className="fx-room-grid">{floor.rooms.map(item => <button type="button" key={item.roomId}
            className={"fx-room" + (roomId === item.roomId ? " selected" : "")}
            onClick={() => setRoomId(item.roomId)} aria-pressed={roomId === item.roomId}>
            <DoorOpen size={21} /><h3>Room {item.room}</h3><strong>{item.roomStatus}</strong>
            {item.resident && <p>{item.resident}</p>}<small>{item.openTickets} open tickets</small>
          </button>)}</div>}
      </Card>
      <Card title={room ? "Room " + room.room : "Room details"}>{room ? <>
        <p>{building.property} · {building.name} · {floor.name}</p>
        <p>{room.roomStatus}{room.roomType && " · " + room.roomType}</p>
        <p>{room.resident || "No resident assigned"}</p>
        <p>{room.openTickets} open tickets</p>
      </> : <EmptyState title="Choose a room" description="Select a room to see who lives there and how many tickets are open." />}</Card>
    </div>}
  </Page>;
}
