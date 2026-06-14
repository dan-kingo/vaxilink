import { api, uploadFile } from "@/lib/axios";
import type { ApiSuccess, MessageResponse, PaginatedData } from "@/types/api";
import type { Child, ChildCreate, ChildUpdate, ListChildrenParams } from "@/types/models";

export async function listChildren(
  params: ListChildrenParams = {},
): Promise<PaginatedData<Child>> {
  const res = await api.get<ApiSuccess<PaginatedData<Child>>>("/children", { params });
  return res.data.data;
}

export async function getChild(id: string): Promise<Child> {
  const res = await api.get<ApiSuccess<Child>>(`/children/${id}`);
  return res.data.data;
}

export async function createChild(payload: ChildCreate): Promise<Child> {
  const res = await api.post<ApiSuccess<Child>>("/children", payload);
  return res.data.data;
}

export async function updateChild(id: string, payload: ChildUpdate): Promise<Child> {
  const res = await api.put<ApiSuccess<Child>>(`/children/${id}`, payload);
  return res.data.data;
}

export async function deleteChild(id: string): Promise<MessageResponse> {
  const res = await api.delete<ApiSuccess<MessageResponse>>(`/children/${id}`);
  return res.data.data;
}

export async function uploadChildPhoto(
  id: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<{ photo_url: string }> {
  return uploadFile<{ photo_url: string }>(`/children/${id}/photo`, file, "photo", onProgress);
}
