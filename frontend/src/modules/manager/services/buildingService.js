import api from "../../../lib/api";

export async function listBuildingRows() {
  const { data } = await api.get("/manager/buildings");
  return data;
}

export function createBuilding(request) {
  return api.post("/manager/buildings", request);
}

export function groupBuildings(rows) {
  const buildings = new Map();
  for (const row of rows) {
    if (row.buildingId === null) continue;
    if (!buildings.has(row.buildingId)) {
      buildings.set(row.buildingId, { id: row.buildingId, name: row.building, property: row.property,
        code: row.code, notes: row.notes, floors: new Map() });
    }
    if (row.floorId === null) continue;
    const floors = buildings.get(row.buildingId).floors;
    if (!floors.has(row.floorId)) floors.set(row.floorId, { id: row.floorId, name: row.floor, rooms: [] });
    if (row.roomId !== null) floors.get(row.floorId).rooms.push(row);
  }
  return [...buildings.values()];
}
