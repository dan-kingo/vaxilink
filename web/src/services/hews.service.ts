import { api } from "@/lib/axios";
import type { ApiSuccess, MessageResponse, PaginatedData } from "@/types/api";
import type {
  HewCaregiverAssignment,
  HewKebeleAssignment,
  HewProfile,
  HewProfileUpdate,
} from "@/types/models";

export type ListHewsParams = { page?: number; limit?: number; q?: string };

export async function listHews(params: ListHewsParams = {}): Promise<PaginatedData<HewProfile>> {
  const res = await api.get<ApiSuccess<PaginatedData<HewProfile>>>("/hews", { params });
  return res.data.data;
}

export async function getHew(profileId: string): Promise<HewProfile> {
  const res = await api.get<ApiSuccess<HewProfile>>(`/hews/${profileId}`);
  return res.data.data;
}

export async function updateHew(profileId: string, payload: HewProfileUpdate): Promise<HewProfile> {
  const res = await api.put<ApiSuccess<HewProfile>>(`/hews/${profileId}`, payload);
  return res.data.data;
}

export async function deleteHew(profileId: string): Promise<MessageResponse> {
  const res = await api.delete<ApiSuccess<MessageResponse>>(`/hews/${profileId}`);
  return res.data.data;
}

export async function listHewKebeleAssignments(
  profileId: string,
): Promise<HewKebeleAssignment[]> {
  const res = await api.get<ApiSuccess<HewKebeleAssignment[]>>(
    `/hews/${profileId}/kebele-assignments`,
  );
  return res.data.data;
}

export async function listHewCaregiverAssignments(
  profileId: string,
): Promise<HewCaregiverAssignment[]> {
  const res = await api.get<ApiSuccess<HewCaregiverAssignment[]>>(
    `/hews/${profileId}/caregiver-assignments`,
  );
  return res.data.data;
}
