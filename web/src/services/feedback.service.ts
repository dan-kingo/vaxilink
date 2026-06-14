import { api } from "@/lib/axios";
import type { ApiSuccess, MessageResponse, PaginatedData } from "@/types/api";
import type { Feedback, FeedbackResolve, ListFeedbackParams } from "@/types/models";

export async function listFeedback(
  params: ListFeedbackParams = {},
): Promise<PaginatedData<Feedback>> {
  const res = await api.get<ApiSuccess<PaginatedData<Feedback>>>("/feedback", { params });
  return res.data.data;
}

export async function getFeedback(id: string): Promise<Feedback> {
  const res = await api.get<ApiSuccess<Feedback>>(`/feedback/${id}`);
  return res.data.data;
}

// Admin moderation: mark resolved / dismissed with optional notes.
export async function resolveFeedback(id: string, payload: FeedbackResolve): Promise<Feedback> {
  const res = await api.put<ApiSuccess<Feedback>>(`/feedback/${id}/resolve`, payload);
  return res.data.data;
}

export async function deleteFeedback(id: string): Promise<MessageResponse> {
  const res = await api.delete<ApiSuccess<MessageResponse>>(`/feedback/${id}`);
  return res.data.data;
}
