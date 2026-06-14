import { api, uploadFile } from "@/lib/axios";
import type { ApiSuccess, MessageResponse, PaginatedData } from "@/types/api";
import type {
  EducationalContent,
  EducationalContentCreate,
  EducationalContentUpdate,
  ListContentParams,
} from "@/types/models";

export async function listContent(
  params: ListContentParams = {},
): Promise<PaginatedData<EducationalContent>> {
  const res = await api.get<ApiSuccess<PaginatedData<EducationalContent>>>("/educational-content", {
    params,
  });
  return res.data.data;
}

export async function getContent(id: string): Promise<EducationalContent> {
  const res = await api.get<ApiSuccess<EducationalContent>>(`/educational-content/${id}`);
  return res.data.data;
}

export async function createContent(
  payload: EducationalContentCreate,
): Promise<EducationalContent> {
  const res = await api.post<ApiSuccess<EducationalContent>>("/educational-content", payload);
  return res.data.data;
}

export async function updateContent(
  id: string,
  payload: EducationalContentUpdate,
): Promise<EducationalContent> {
  const res = await api.put<ApiSuccess<EducationalContent>>(`/educational-content/${id}`, payload);
  return res.data.data;
}

export async function deleteContent(id: string): Promise<MessageResponse> {
  const res = await api.delete<ApiSuccess<MessageResponse>>(`/educational-content/${id}`);
  return res.data.data;
}

export async function publishContent(id: string): Promise<EducationalContent> {
  const res = await api.put<ApiSuccess<EducationalContent>>(`/educational-content/${id}/publish`, {});
  return res.data.data;
}

export async function unpublishContent(id: string): Promise<EducationalContent> {
  const res = await api.put<ApiSuccess<EducationalContent>>(
    `/educational-content/${id}/unpublish`,
    {},
  );
  return res.data.data;
}

export async function uploadContentMedia(
  id: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<EducationalContent> {
  return uploadFile<EducationalContent>(
    `/educational-content/${id}/media`,
    file,
    "media",
    onProgress,
  );
}
