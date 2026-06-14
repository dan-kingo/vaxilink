import { api } from "@/lib/axios";
import type { ApiSuccess, MessageResponse } from "@/types/api";
import type {
  ComputedDose,
  ScheduleRule,
  ScheduleRuleCreate,
  ScheduleRuleUpdate,
} from "@/types/models";

export async function listScheduleRules(vaccineId?: string): Promise<ScheduleRule[]> {
  const res = await api.get<ApiSuccess<ScheduleRule[]>>("/schedules", {
    params: { vaccine_id: vaccineId },
  });
  return res.data.data;
}

export async function getScheduleRule(id: string): Promise<ScheduleRule> {
  const res = await api.get<ApiSuccess<ScheduleRule>>(`/schedules/${id}`);
  return res.data.data;
}

export async function createScheduleRule(payload: ScheduleRuleCreate): Promise<ScheduleRule> {
  const res = await api.post<ApiSuccess<ScheduleRule>>("/schedules", payload);
  return res.data.data;
}

export async function updateScheduleRule(
  id: string,
  payload: ScheduleRuleUpdate,
): Promise<ScheduleRule> {
  const res = await api.put<ApiSuccess<ScheduleRule>>(`/schedules/${id}`, payload);
  return res.data.data;
}

export async function deleteScheduleRule(id: string): Promise<MessageResponse> {
  const res = await api.delete<ApiSuccess<MessageResponse>>(`/schedules/${id}`);
  return res.data.data;
}

export async function computeSchedule(childId: string): Promise<ComputedDose[]> {
  const res = await api.get<ApiSuccess<ComputedDose[]>>("/schedules/compute", {
    params: { child_id: childId },
  });
  return res.data.data;
}
