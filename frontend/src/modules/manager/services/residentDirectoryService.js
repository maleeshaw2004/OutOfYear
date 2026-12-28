import api from "../../../lib/api";

const path = "/manager/residents";

export async function listResidents() {
  const { data } = await api.get(path);
  return data;
}

export async function listRooms() {
  const { data } = await api.get(path + "/rooms");
  return data;
}

export function moveResidentOut(id) {
  return api.patch(path + "/" + id + "/move-out");
}

export function createResident(form) {
  return api.post(path, form);
}
