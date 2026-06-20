import { api, uploadFile } from "@/lib/axios";
import type { ApiSuccess, MessageResponse, PaginatedData } from "@/types/api";
import type {
  ContentAttachment,
  ContentStats,
  ContentStatsParams,
  ContentWorkflowStage,
  EducationalContent,
  EducationalContentCreate,
  EducationalContentDetail,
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

export async function getContentStats(
  params: ContentStatsParams = {},
): Promise<ContentStats> {
  const res = await api.get<ApiSuccess<ContentStats>>("/educational-content/stats", { params });
  return res.data.data;
}

export async function getContent(id: string): Promise<EducationalContentDetail> {
  const res = await api.get<ApiSuccess<EducationalContentDetail>>(`/educational-content/${id}`);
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
): Promise<EducationalContentDetail> {
  const res = await api.put<ApiSuccess<EducationalContentDetail>>(
    `/educational-content/${id}`,
    payload,
  );
  return res.data.data;
}

export async function deleteContent(id: string): Promise<MessageResponse> {
  const res = await api.delete<ApiSuccess<MessageResponse>>(`/educational-content/${id}`);
  return res.data.data;
}

export async function publishContent(id: string): Promise<EducationalContentDetail> {
  const res = await api.put<ApiSuccess<EducationalContentDetail>>(
    `/educational-content/${id}/publish`,
    {},
  );
  return res.data.data;
}

export async function unpublishContent(id: string): Promise<EducationalContent> {
  const res = await api.put<ApiSuccess<EducationalContent>>(
    `/educational-content/${id}/unpublish`,
    {},
  );
  return res.data.data;
}

export async function transitionWorkflow(
  id: string,
  stage: ContentWorkflowStage,
  note?: string,
): Promise<EducationalContentDetail> {
  const res = await api.put<ApiSuccess<EducationalContentDetail>>(
    `/educational-content/${id}/workflow`,
    { stage, note },
  );
  return res.data.data;
}

export async function uploadThumbnail(id: string, file: File): Promise<EducationalContent> {
  return uploadFile<EducationalContent>(
    `/educational-content/${id}/thumbnail`,
    file,
    "thumbnail",
  );
}

export async function addContentAttachment(id: string, file: File): Promise<ContentAttachment> {
  return uploadFile<ContentAttachment>(`/educational-content/${id}/attachments`, file, "file");
}

export async function deleteContentAttachment(
  id: string,
  attachmentId: string,
): Promise<MessageResponse> {
  const res = await api.delete<ApiSuccess<MessageResponse>>(
    `/educational-content/${id}/attachments/${attachmentId}`,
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
