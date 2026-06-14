import { api } from "@/lib/axios";
import type { ApiSuccess, MessageResponse, PaginatedData } from "@/types/api";
import type { FollowUp, FollowUpCreate, FollowUpUpdate } from "@/types/models";

export type ListFollowUpsParams = {
  page?: number;
  limit?: number;
  status?: FollowUp["status"];
  child_id?: string;
  hew_profile_id?: string;
};

export async function listFollowUps(
  params: ListFollowUpsParams = {},
): Promise<PaginatedData<FollowUp>> {
  const res = await api.get<ApiSuccess<PaginatedData<FollowUp>>>("/follow-ups", { params });
  return res.data.data;
}

export async function getFollowUp(id: string): Promise<FollowUp> {
  const res = await api.get<ApiSuccess<FollowUp>>(`/follow-ups/${id}`);
  return res.data.data;
}

export async function createFollowUp(payload: FollowUpCreate): Promise<FollowUp> {
  const res = await api.post<ApiSuccess<FollowUp>>("/follow-ups", payload);
  return res.data.data;
}

export async function updateFollowUp(id: string, payload: FollowUpUpdate): Promise<FollowUp> {
  const res = await api.put<ApiSuccess<FollowUp>>(`/follow-ups/${id}`, payload);
  return res.data.data;
}

export async function deleteFollowUp(id: string): Promise<MessageResponse> {
  const res = await api.delete<ApiSuccess<MessageResponse>>(`/follow-ups/${id}`);
  return res.data.data;
}
