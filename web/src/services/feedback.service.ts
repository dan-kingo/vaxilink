import { api } from "@/lib/axios";
import type { ApiSuccess, MessageResponse, PaginatedData } from "@/types/api";
import type {
  FeedbackAttachment,
  FeedbackDetail,
  FeedbackListItem,
  FeedbackMessage,
  FeedbackResolve,
  FeedbackStats,
  FeedbackStatsParams,
  FeedbackStatus,
  ListFeedbackParams,
} from "@/types/models";

export async function listFeedback(
  params: ListFeedbackParams = {},
): Promise<PaginatedData<FeedbackListItem>> {
  const res = await api.get<ApiSuccess<PaginatedData<FeedbackListItem>>>("/feedback", {
    params,
  });
  return res.data.data;
}

export async function getFeedbackStats(
  params: FeedbackStatsParams = {},
): Promise<FeedbackStats> {
  const res = await api.get<ApiSuccess<FeedbackStats>>("/feedback/stats", { params });
  return res.data.data;
}

export async function getFeedback(id: string): Promise<FeedbackDetail> {
  const res = await api.get<ApiSuccess<FeedbackDetail>>(`/feedback/${id}`);
  return res.data.data;
}

// Admin moderation: legacy combined resolve (status + notes).
export async function resolveFeedback(
  id: string,
  payload: FeedbackResolve,
): Promise<FeedbackDetail> {
  const res = await api.put<ApiSuccess<FeedbackDetail>>(`/feedback/${id}/resolve`, payload);
  return res.data.data;
}

export async function changeFeedbackStatus(
  id: string,
  payload: { status: FeedbackStatus; note?: string },
): Promise<FeedbackDetail> {
  const res = await api.put<ApiSuccess<FeedbackDetail>>(`/feedback/${id}/status`, payload);
  return res.data.data;
}

export async function updateFeedbackNotes(
  id: string,
  resolution_notes: string | null,
): Promise<FeedbackDetail> {
  const res = await api.put<ApiSuccess<FeedbackDetail>>(`/feedback/${id}/notes`, {
    resolution_notes,
  });
  return res.data.data;
}

export async function escalateFeedback(
  id: string,
  note?: string,
): Promise<FeedbackDetail> {
  const res = await api.post<ApiSuccess<FeedbackDetail>>(`/feedback/${id}/escalate`, {
    note,
  });
  return res.data.data;
}

export async function addFeedbackMessage(
  id: string,
  body: string,
): Promise<FeedbackMessage> {
  const res = await api.post<ApiSuccess<FeedbackMessage>>(`/feedback/${id}/messages`, {
    body,
  });
  return res.data.data;
}

export async function uploadFeedbackAttachment(
  id: string,
  file: File,
): Promise<FeedbackAttachment> {
  const form = new FormData();
  form.append("file", file);
  const res = await api.post<ApiSuccess<FeedbackAttachment>>(
    `/feedback/${id}/attachments`,
    form,
    { headers: { "Content-Type": "multipart/form-data" } },
  );
  return res.data.data;
}

export async function deleteFeedback(id: string): Promise<MessageResponse> {
  const res = await api.delete<ApiSuccess<MessageResponse>>(`/feedback/${id}`);
  return res.data.data;
}
