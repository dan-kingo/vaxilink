import { api } from "@/lib/axios";
import type { ApiSuccess, MessageResponse, PaginatedData } from "@/types/api";
import type { CaregiverProfile, CaregiverProfileUpdate } from "@/types/models";

export type ListCaregiversParams = { page?: number; limit?: number; q?: string };

export async function listCaregivers(
  params: ListCaregiversParams = {},
): Promise<PaginatedData<CaregiverProfile>> {
  const res = await api.get<ApiSuccess<PaginatedData<CaregiverProfile>>>("/caregivers", { params });
  return res.data.data;
}

export async function getCaregiver(profileId: string): Promise<CaregiverProfile> {
  const res = await api.get<ApiSuccess<CaregiverProfile>>(`/caregivers/${profileId}`);
  return res.data.data;
}

export async function updateCaregiver(
  profileId: string,
  payload: CaregiverProfileUpdate,
): Promise<CaregiverProfile> {
  const res = await api.put<ApiSuccess<CaregiverProfile>>(`/caregivers/${profileId}`, payload);
  return res.data.data;
}

export async function deleteCaregiver(profileId: string): Promise<MessageResponse> {
  const res = await api.delete<ApiSuccess<MessageResponse>>(`/caregivers/${profileId}`);
  return res.data.data;
}
