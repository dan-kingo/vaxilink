"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  computeSchedule,
  createScheduleRule,
  deleteScheduleRule,
  getScheduleRule,
  listScheduleRules,
  updateScheduleRule,
} from "@/services/schedules.service";
import type { ScheduleRuleCreate, ScheduleRuleUpdate } from "@/types/models";
import { queryKeys } from "./query-keys";

export function useScheduleRules(vaccineId?: string) {
  return useQuery({
    queryKey: queryKeys.schedules.list(vaccineId),
    queryFn: () => listScheduleRules(vaccineId),
  });
}

export function useScheduleRule(id: string) {
  return useQuery({
    queryKey: queryKeys.schedules.detail(id),
    queryFn: () => getScheduleRule(id),
    enabled: !!id,
  });
}

export function useComputeSchedule(childId: string) {
  return useQuery({
    queryKey: queryKeys.schedules.compute(childId),
    queryFn: () => computeSchedule(childId),
    enabled: !!childId,
  });
}

export function useCreateScheduleRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ScheduleRuleCreate) => createScheduleRule(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.schedules.all }),
  });
}

export function useUpdateScheduleRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ScheduleRuleUpdate }) =>
      updateScheduleRule(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.schedules.all }),
  });
}

export function useDeleteScheduleRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteScheduleRule(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.schedules.all }),
  });
}
