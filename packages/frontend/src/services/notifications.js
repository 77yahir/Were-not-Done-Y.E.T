import { apiFetch } from "./api";

export function getNotifications() {
  return apiFetch("/notifications/");
}

export function markAsRead(notificationId) {
  return apiFetch(`/notifications/${notificationId}/read`, {
    method: "PATCH"
  });
}

export function deleteNotification(notificationId) {
  return apiFetch(`/notifications/${notificationId}`, {
    method: "DELETE"
  });
}
