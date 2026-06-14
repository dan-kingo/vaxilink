import { api } from "@/lib/axios";
import type { ApiSuccess, MessageResponse, PaginatedData } from "@/types/api";
import type { HomeVisit, HomeVisitCreate, HomeVisitUpdate } from "@/types/models";

export type ListHomeVisitsParams = {
  page?: number;
  limit?: number;
  status?: HomeVisit["status"];
  hew_profile_id?: string;
  child_id?: string;
};

export async function listHomeVisits(
  params: ListHomeVisitsParams = {},
): Promise<PaginatedData<HomeVisit>> {
  const res = await api.get<ApiSuccess<PaginatedData<HomeVisit>>>("/home-visits", { params });
  return res.data.data;
}

export async function getHomeVisit(id: string): Promise<HomeVisit> {
  const res = await api.get<ApiSuccess<HomeVisit>>(`/home-visits/${id}`);
  return res.data.data;
}

export async function createHomeVisit(payload: HomeVisitCreate): Promise<HomeVisit> {
  const res = await api.post<ApiSuccess<HomeVisit>>("/home-visits", payload);
  return res.data.data;
}

export async function updateHomeVisit(id: string, payload: HomeVisitUpdate): Promise<HomeVisit> {
  const res = await api.put<ApiSuccess<HomeVisit>>(`/home-visits/${id}`, payload);
  return res.data.data;
}

export async function completeHomeVisit(id: string): Promise<HomeVisit> {
  const res = await api.put<ApiSuccess<HomeVisit>>(`/home-visits/${id}/complete`, {});
  return res.data.data;
}

export async function deleteHomeVisit(id: string): Promise<MessageResponse> {
  const res = await api.delete<ApiSuccess<MessageResponse>>(`/home-visits/${id}`);
  return res.data.data;
}
