import { api, uploadFile } from "@/lib/axios";
import type { ApiSuccess, AuthProfile, MessageResponse, PaginatedData } from "@/types/api";
import type { ListProfilesParams, Profile, ProfileUpdate } from "@/types/models";

// --- Current admin's own profile ---

export async function getMe(): Promise<AuthProfile> {
  const res = await api.get<ApiSuccess<AuthProfile>>("/profiles/me");
  return res.data.data;
}

export async function updateMe(payload: ProfileUpdate): Promise<AuthProfile> {
  const res = await api.put<ApiSuccess<AuthProfile>>("/profiles/me", payload);
  return res.data.data;
}

export async function uploadAvatar(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<{ avatar_url: string }> {
  return uploadFile<{ avatar_url: string }>("/profiles/avatar", file, "avatar", onProgress);
}

// --- Admin user management ---

export async function listProfiles(
  params: ListProfilesParams = {},
): Promise<PaginatedData<Profile>> {
  const res = await api.get<ApiSuccess<PaginatedData<Profile>>>("/profiles", { params });
  return res.data.data;
}

export async function getProfile(id: string): Promise<Profile> {
  const res = await api.get<ApiSuccess<Profile>>(`/profiles/${id}`);
  return res.data.data;
}

export async function adminUpdateProfile(id: string, payload: ProfileUpdate): Promise<Profile> {
  const res = await api.patch<ApiSuccess<Profile>>(`/profiles/${id}`, payload);
  return res.data.data;
}

export async function deactivateProfile(id: string): Promise<MessageResponse> {
  const res = await api.delete<ApiSuccess<MessageResponse>>(`/profiles/${id}`);
  return res.data.data;
}
