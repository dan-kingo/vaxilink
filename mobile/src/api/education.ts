import { client } from "./client"
import type { ApiSuccess, PaginatedResponse } from "@/types/api"

export type ContentAudience = "caregiver" | "hew" | "admin" | "all"
export type ContentWorkflowStage = "draft" | "under_review" | "approved" | "published"

export type EducationalContent = {
  id: string
  title: string
  slug: string
  body: string
  short_description: string | null
  category: string | null
  language: string
  audience: ContentAudience
  is_published: boolean
  workflow_status: ContentWorkflowStage
  media_type: "image" | "audio" | "video" | null
  media_url: string | null
  thumbnail_url: string | null
  views: number
  engagement_rate: number
  created_by_profile_id: string | null
  published_at: string | null
  created_at: string
  updated_at: string
}

export type ContentAttachment = {
  id: string
  content_id: string
  file_name: string
  file_url: string
  file_size: number
  content_type: string | null
  created_at: string
}

export type EducationalContentDetail = EducationalContent & {
  attachments: ContentAttachment[]
}

export function listEducationalContent(params: {
  page?: number
  limit?: number
  audience?: string
  is_published?: boolean
  category?: string
  search?: string
}) {
  return client.get<PaginatedResponse<EducationalContent>>("/educational-content", { params })
}

export function getEducationalContentById(id: string) {
  return client.get<ApiSuccess<EducationalContentDetail>>(`/educational-content/${id}`)
}

export function incrementContentView(id: string) {
  return client.post<ApiSuccess<{ views: number }>>(`/educational-content/${id}/view`)
}
