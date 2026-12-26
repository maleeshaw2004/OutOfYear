import api from "../../../lib/api";

const path = "/manager/notifications";

export async function listNotifications() {
  const { data } = await api.get(path);
  return data;
}

export async function getUnreadCount(signal) {
  const { data } = await api.get(path + "/unread-count", { signal });
  return data.unread;
}

export function markNotificationRead(id) {
  return api.patch(path + "/" + id + "/read");
}

export function markAllNotificationsRead() {
  return api.patch(path + "/read-all");
}
