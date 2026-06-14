import { api } from "@/lib/axios";
import type { ApiSuccess, MessageResponse, PaginatedData } from "@/types/api";
import type { Reminder, ReminderCreate, ReminderUpdate } from "@/types/models";

export type ListRemindersParams = {
  page?: number;
  limit?: number;
  status?: Reminder["status"];
  reminder_type?: Reminder["reminder_type"];
  child_id?: string;
};

export async function listReminders(
  params: ListRemindersParams = {},
): Promise<PaginatedData<Reminder>> {
  const res = await api.get<ApiSuccess<PaginatedData<Reminder>>>("/reminders", { params });
  return res.data.data;
}

export async function getReminder(id: string): Promise<Reminder> {
  const res = await api.get<ApiSuccess<Reminder>>(`/reminders/${id}`);
  return res.data.data;
}

export async function createReminder(payload: ReminderCreate): Promise<Reminder> {
  const res = await api.post<ApiSuccess<Reminder>>("/reminders", payload);
  return res.data.data;
}

export async function updateReminder(id: string, payload: ReminderUpdate): Promise<Reminder> {
  const res = await api.put<ApiSuccess<Reminder>>(`/reminders/${id}`, payload);
  return res.data.data;
}

export async function deleteReminder(id: string): Promise<MessageResponse> {
  const res = await api.delete<ApiSuccess<MessageResponse>>(`/reminders/${id}`);
  return res.data.data;
}
