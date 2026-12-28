import api from "../../../lib/api";

const path = "/manager/events";
export const eventTypes = ["Water Cut", "Power Cut", "Maintenance", "Festival", "General"];

export async function listEvents() {
  const { data } = await api.get(path);
  return data;
}

export async function listEventAreas() {
  const { data } = await api.get(path + "/areas");
  return data;
}

export function publishEvent(event) {
  return api.post(path, event);
}

export function completeEvent(id) {
  return api.patch(path + "/" + id + "/complete");
}
