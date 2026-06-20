import { client } from "./client"
import type { ApiSuccess, PaginatedResponse } from "@/types/api"

export type FollowUpStatus = "planned" | "completed" | "missed" | "cancelled"

export type FollowUp = {
  id: string
  child_id: string
  hew_profile_id: string | null
  scheduled_for: string
  status: FollowUpStatus
  priority_rank: number
  notes: string | null
  created_by_profile_id: string | null
  completed_at: string | null
  created_at: string
  updated_at: string
}

export type FollowUpCreate = {
  child_id: string
  scheduled_for: string
  status?: FollowUpStatus
  priority_rank?: number
  notes?: string | null
}

export type FollowUpUpdate = Partial<Omit<FollowUpCreate, "child_id">>

export function listFollowUps(params: {
  page?: number
  limit?: number
  child_id?: string
  hew_profile_id?: string
  status?: FollowUpStatus
}) {
  return client.get<PaginatedResponse<FollowUp>>("/follow-ups", { params })
}

export function getFollowUp(id: string) {
  return client.get<ApiSuccess<FollowUp>>(`/follow-ups/${id}`)
}

export function createFollowUp(data: FollowUpCreate) {
  return client.post<ApiSuccess<FollowUp>>("/follow-ups", data)
}

export function updateFollowUp(id: string, data: FollowUpUpdate) {
  return client.put<ApiSuccess<FollowUp>>(`/follow-ups/${id}`, data)
}
