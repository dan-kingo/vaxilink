"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createReminder,
  deleteReminder,
  getReminder,
  listReminders,
  updateReminder,
  type ListRemindersParams,
} from "@/services/reminders.service";
import type { ReminderCreate, ReminderUpdate } from "@/types/models";
import { queryKeys } from "./query-keys";

export function useReminders(params: ListRemindersParams = {}) {
  return useQuery({
    queryKey: queryKeys.reminders.list(params),
    queryFn: () => listReminders(params),
  });
}

export function useReminder(id: string) {
  return useQuery({
    queryKey: queryKeys.reminders.detail(id),
    queryFn: () => getReminder(id),
    enabled: !!id,
  });
}

export function useCreateReminder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ReminderCreate) => createReminder(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.reminders.all }),
  });
}

export function useUpdateReminder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ReminderUpdate }) =>
      updateReminder(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.reminders.all }),
  });
}

export function useDeleteReminder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteReminder(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.reminders.all }),
  });
}
