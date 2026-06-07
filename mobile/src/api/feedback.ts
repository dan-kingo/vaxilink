import { client } from "./client"
import type { ApiSuccess, PaginatedResponse } from "@/types/api"

export type FeedbackItem = {
  id: string
  submitted_by_profile_id: string | null
  category: string
  subject: string
  message: string
  status: "open" | "in_review" | "resolved" | "dismissed"
  resolution_notes: string | null
  resolved_by_profile_id: string | null
  resolved_at: string | null
  created_at: string
  updated_at: string
}

export function getMyFeedbackHistory(profileId: string, page = 1, limit = 20) {
  return client.get<PaginatedResponse<FeedbackItem>>("/feedback", {
    params: { page, limit, submitted_by: profileId },
  })
}

export function submitFeedback(data: { category: string; subject: string; message: string }) {
  return client.post<ApiSuccess<FeedbackItem>>("/feedback", data)
}

export function updateFeedback(id: string, data: { category?: string; subject?: string; message?: string }) {
  return client.put<ApiSuccess<FeedbackItem>>(`/feedback/${id}`, data)
}

export function deleteFeedback(id: string) {
  return client.delete<ApiSuccess<{ message: string }>>(`/feedback/${id}`)
}
