import api from "../../../lib/api";

const get = (path, options) => api.get("/resident" + path, options).then(response => response.data);
const ticketPath = id => "/maintenance-tickets/" + id;

export const getProperties = () => get("/dashboard/my-properties");
export const getCategories = () => get("/maintenance-tickets/categories");
export const getNotices = () => get("/notices");
export const getNotifications = () => get("/notifications");
export const getProfile = () => get("/profile");
export const getActivity = id => get(ticketPath(id) + "/activity");
export const getComments = id => get(ticketPath(id) + "/comments");
export const addComment = (id, message) => api.post("/resident" + ticketPath(id) + "/comments", { message });
export const getFeedback = id => get(ticketPath(id) + "/feedback");
export const getPhoto = id => get(ticketPath(id) + "/photo", { responseType: "blob" });
export const getSimilar = (unitId, title) => get("/maintenance-tickets/similar", { params: { unitId, title } });
export const saveProfile = form => api.put("/resident/profile", form).then(response => response.data);
export const changePassword = form => api.put("/resident/profile/password", form);
export const markRead = id => api.patch(id == null ? "/resident/notifications/read-all" : "/resident/notifications/" + id + "/read");
export const rateRepair = (id, form) => api.post("/resident" + ticketPath(id) + "/feedback", form);
export const reopenRepair = (id, reason) => api.post("/resident" + ticketPath(id) + "/reopen", { reason });

export function residentError(error, fallback) {
  if (error.response?.status === 401) return "Your session has ended. Sign in again.";
  if (error.code === "ERR_NETWORK") return "Could not reach the server. Try again when it is running.";
  if (error.code === "ECONNABORTED") return "The request timed out. Please try again.";
  return error.response?.data?.message || fallback;
}
