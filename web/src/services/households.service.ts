import { api } from "@/lib/axios";
import type { ApiSuccess, MessageResponse, PaginatedData } from "@/types/api";
import type { Household, HouseholdCreate, HouseholdUpdate } from "@/types/models";

export type ListHouseholdsParams = {
  page?: number;
  limit?: number;
  q?: string;
  region_id?: string;
  zone_id?: string;
  woreda_id?: string;
  kebele_id?: string;
};

export async function listHouseholds(
  params: ListHouseholdsParams = {},
): Promise<PaginatedData<Household>> {
  const res = await api.get<ApiSuccess<PaginatedData<Household>>>("/households", { params });
  return res.data.data;
}

export async function getHousehold(id: string): Promise<Household> {
  const res = await api.get<ApiSuccess<Household>>(`/households/${id}`);
  return res.data.data;
}

export async function createHousehold(payload: HouseholdCreate): Promise<Household> {
  const res = await api.post<ApiSuccess<Household>>("/households", payload);
  return res.data.data;
}

export async function updateHousehold(id: string, payload: HouseholdUpdate): Promise<Household> {
  const res = await api.put<ApiSuccess<Household>>(`/households/${id}`, payload);
  return res.data.data;
}

export async function deleteHousehold(id: string): Promise<MessageResponse> {
  const res = await api.delete<ApiSuccess<MessageResponse>>(`/households/${id}`);
  return res.data.data;
}
