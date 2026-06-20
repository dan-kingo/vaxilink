import { client } from "./client"
import type { ApiSuccess, PaginatedResponse } from "@/types/api"

export type NotificationCategory = "coverage" | "zero_dose" | "feedback" | "system"
export type NotificationPriority = "high" | "medium" | "low"

export type NotificationItem = {
  id: string
  profile_id: string
  category: NotificationCategory
  priority: NotificationPriority
  title: string
  body: string
  data: Record<string, unknown>
  is_read: boolean
  is_resolved: boolean
  read_at: string | null
  resolved_at: string | null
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

export function deleteNotification(id: string) {
  return client.delete<ApiSuccess<{ message: string }>>(`/notifications/${id}`)
}
