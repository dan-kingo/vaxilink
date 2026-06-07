import { client } from "./client"
import type { ApiSuccess, PaginatedResponse } from "@/types/api"

export type EducationalContent = {
  id: string
  title: string
  slug: string
  body: string
  category: string | null
  audience: "caregiver" | "hew" | "admin" | "all"
  is_published: boolean
  media_type: "image" | "audio" | "video" | null
  media_url: string | null
  created_by_profile_id: string | null
  published_at: string | null
  created_at: string
  updated_at: string
}

export function listEducationalContent(params: {
  page?: number
  limit?: number
  audience?: string
  category?: string
  search?: string
}) {
  return client.get<PaginatedResponse<EducationalContent>>("/educational-content", { params })
}

export function getEducationalContentById(id: string) {
  return client.get<ApiSuccess<EducationalContent>>(`/educational-content/${id}`)
}
