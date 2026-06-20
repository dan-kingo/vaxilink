import { client } from "./client"
import type { ApiSuccess, PaginatedResponse } from "@/types/api"

export type HomeVisitStatus = "planned" | "completed" | "missed" | "cancelled"

export type HomeVisit = {
  id: string
  hew_profile_id: string
  child_id: string | null
  household_id: string | null
  scheduled_for: string
  visit_purpose: string
  status: HomeVisitStatus
  notes: string | null
  latitude: number | null
  longitude: number | null
  completed_at: string | null
  created_at: string
  updated_at: string
}

export type HomeVisitCreate = {
  child_id?: string | null
  household_id?: string | null
  scheduled_for: string
  visit_purpose: string
  status?: HomeVisitStatus
  notes?: string | null
  latitude?: number | null
  longitude?: number | null
}

export type HomeVisitUpdate = Partial<HomeVisitCreate>

export function listHomeVisits(params: {
  page?: number
  limit?: number
  hew_profile_id?: string
  child_id?: string
  status?: HomeVisitStatus
  scheduled_from?: string
  scheduled_to?: string
}) {
  return client.get<PaginatedResponse<HomeVisit>>("/home-visits", { params })
}

export function getHomeVisit(id: string) {
  return client.get<ApiSuccess<HomeVisit>>(`/home-visits/${id}`)
}

export function createHomeVisit(data: HomeVisitCreate) {
  return client.post<ApiSuccess<HomeVisit>>("/home-visits", data)
}

export function updateHomeVisit(id: string, data: HomeVisitUpdate) {
  return client.put<ApiSuccess<HomeVisit>>(`/home-visits/${id}`, data)
}

export function completeHomeVisit(id: string, notes?: string | null) {
  return client.put<ApiSuccess<HomeVisit>>(`/home-visits/${id}/complete`, { notes })
}
