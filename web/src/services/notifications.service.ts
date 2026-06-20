import { api } from "@/lib/axios";
import type { ApiSuccess, MessageResponse, PaginatedData } from "@/types/api";
import type {
  ListNotificationsParams,
  Notification,
  NotificationStats,
  NotificationStatsParams,
} from "@/types/models";

export async function listNotifications(
  params: ListNotificationsParams = {},
): Promise<PaginatedData<Notification>> {
  const res = await api.get<ApiSuccess<PaginatedData<Notification>>>(
    "/notifications",
    { params },
  );
  return res.data.data;
}

export async function getNotificationStats(
  params: NotificationStatsParams = {},
): Promise<NotificationStats> {
  const res = await api.get<ApiSuccess<NotificationStats>>(
    "/notifications/stats",
    { params },
  );
  return res.data.data;
}

export async function getUnreadNotificationCount(): Promise<number> {
  const res = await api.get<ApiSuccess<{ unread_count: number }>>(
    "/notifications/unread-count",
  );
  return res.data.data.unread_count;
}

export async function markNotificationRead(id: string): Promise<MessageResponse> {
  const res = await api.put<ApiSuccess<MessageResponse>>(
    `/notifications/${id}/read`,
  );
  return res.data.data;
}

export async function markAllNotificationsRead(): Promise<MessageResponse> {
  const res = await api.put<ApiSuccess<MessageResponse>>(
    "/notifications/read-all",
  );
  return res.data.data;
}

export async function resolveNotification(id: string): Promise<MessageResponse> {
  const res = await api.put<ApiSuccess<MessageResponse>>(
    `/notifications/${id}/resolve`,
  );
  return res.data.data;
}

export async function deleteNotification(id: string): Promise<MessageResponse> {
  const res = await api.delete<ApiSuccess<MessageResponse>>(
    `/notifications/${id}`,
  );
  return res.data.data;
}
