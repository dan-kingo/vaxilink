import { client } from "./client"
import type { ApiSuccess, PaginatedResponse } from "@/types/api"

export type ReminderItem = {
  id: string
  child_id: string
  vaccine_id: string | null
  due_date: string
  reminder_type: "upcoming" | "missed" | "follow_up"
  channel: "push" | "sms" | "email"
  status: "pending" | "sent" | "failed" | "cancelled"
  scheduled_at: string
  sent_at: string | null
  payload: Record<string, unknown>
  created_at: string
  updated_at: string
  child: { first_name: string; last_name: string | null } | null
}

export function getMyReminders() {
  return client.get<ApiSuccess<ReminderItem[]>>("/reminders/my")
}

export function getReminder(id: string) {
  return client.get<ApiSuccess<ReminderItem>>(`/reminders/${id}`)
}

export type ReminderCreate = {
  child_id: string
  vaccine_id?: string | null
  due_date: string
  reminder_type: "upcoming" | "missed" | "follow_up"
  channel?: "push" | "sms" | "email"
}

export type ReminderUpdate = Partial<Omit<ReminderCreate, "child_id">> & {
  status?: "pending" | "sent" | "failed" | "cancelled"
}

export function listReminders(params: {
  page?: number
  limit?: number
  child_id?: string
  status?: "pending" | "sent" | "failed" | "cancelled"
  reminder_type?: "upcoming" | "missed" | "follow_up"
}) {
  return client.get<PaginatedResponse<ReminderItem>>("/reminders", { params })
}

export function createReminder(data: ReminderCreate) {
  return client.post<ApiSuccess<ReminderItem>>("/reminders", data)
}

export function updateReminder(id: string, data: ReminderUpdate) {
  return client.put<ApiSuccess<ReminderItem>>(`/reminders/${id}`, data)
}
