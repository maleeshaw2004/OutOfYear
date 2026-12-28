import api from "../../lib/api";

export async function getAdmin(path, config) {
  const { data } = await api.get("/admin/" + path, config);
  return data;
}

export async function saveAdmin(path, value, id) {
  const url = "/admin/" + path;
  const { data } = id ? await api.put(url + "/" + id, value) : await api.post(url, value);
  return data;
}

export async function updateAdmin(path, value) {
  const { data } = await api.put("/admin/" + path, value);
  return data;
}

export function readAdminNotice(id) {
  return api.patch("/admin/notifications/" + id);
}


export const money = new Intl.NumberFormat("en-LK", { style: "currency", currency: "LKR" });

export function adminError(failure, fallback) {
  if (failure.response?.status === 401) return "Your session has ended. Sign in again.";
  if (failure.response?.status === 403) return "You do not have permission to perform this action.";
  if (failure.code === "ECONNABORTED") return "The request timed out. Please try again.";
  if (failure.code === "ERR_NETWORK") return "Could not reach Spring Boot. Check that the backend is running.";
  return failure.response?.data?.message || fallback;
}
