import { client } from "./client"
import type { ApiSuccess, PaginatedResponse } from "@/types/api"

export type FeedbackStatus = "new" | "pending" | "in_progress" | "resolved"
export type FeedbackPriority = "high" | "medium" | "low"

export type FeedbackItem = {
  id: string
  reference: number
  submitted_by_profile_id: string | null
  category: string
  subject: string
  message: string
  status: FeedbackStatus
  priority: FeedbackPriority
  resolution_notes: string | null
  resolved_by_profile_id: string | null
  resolved_at: string | null
  escalated_at: string | null
  created_at: string
  updated_at: string
}

export type FeedbackMessage = {
  id: string
  feedback_id: string
  author_profile_id: string | null
  type: "reply" | "system"
  body: string
  created_at: string
  author?: { full_name: string; role: string; avatar_url: string | null } | null
}

export type FeedbackAttachment = {
  id: string
  feedback_id: string
  file_name: string
  file_url: string
  file_size: number
  content_type: string | null
  created_at: string
}

export type FeedbackStatusHistory = {
  id: string
  feedback_id: string
  status: FeedbackStatus
  note: string | null
  changed_by_profile_id: string | null
  created_at: string
  changed_by?: { full_name: string; role: string } | null
}

export type FeedbackDetail = FeedbackItem & {
  attachments: FeedbackAttachment[]
  messages: FeedbackMessage[]
  history: FeedbackStatusHistory[]
}

export function getFeedbackById(id: string) {
  return client.get<ApiSuccess<FeedbackDetail>>(`/feedback/${id}`)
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
