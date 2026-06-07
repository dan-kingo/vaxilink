import { client } from "./client"
import type { ApiSuccess, PaginatedResponse } from "@/types/api"

export type NotificationItem = {
  id: string
  profile_id: string
  title: string
  body: string
  data: Record<string, unknown>
  is_read: boolean
  created_at: string
}

export function getNotifications(page = 1, limit = 20) {
  return client.get<PaginatedResponse<NotificationItem>>("/notifications", {
    params: { page, limit },
  })
}

export function getUnreadCount() {
  return client.get<ApiSuccess<{ unread_count: number }>>("/notifications/unread-count")
}

export function markNotificationRead(id: string) {
  return client.put<ApiSuccess<{ message: string }>>(`/notifications/${id}/read`)
}

export function markAllNotificationsRead() {
  return client.put<ApiSuccess<{ message: string }>>("/notifications/read-all")
}
