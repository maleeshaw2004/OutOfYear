import api from "../../../lib/api";

export async function listAssets() {
  const { data } = await api.get("/manager/assets");
  return data;
}

export async function listAssetBuildings() {
  const { data } = await api.get("/manager/assets/buildings");
  return data;
}

export function createAsset(asset) {
  return api.post("/manager/assets", asset);
}

export async function listAssetServices(id) {
  const { data } = await api.get("/manager/assets/" + id + "/services");
  return data;
}

export function logAssetService(id, service) {
  return api.post("/manager/assets/" + id + "/services", service);
}

export function saveAssetPhoto(id, photo) {
  return api.patch("/manager/assets/" + id + "/photo", { photo });
}
