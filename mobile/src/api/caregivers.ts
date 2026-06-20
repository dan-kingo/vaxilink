import { client } from "./client"
import type { ApiSuccess, PaginatedResponse } from "@/types/api"

export type CaregiverProfile = {
  profile_id: string
  household_id: string | null
  emergency_contact_name: string | null
  emergency_contact_phone: string | null
  preferred_language: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export function listCaregivers(params: { page?: number; limit?: number; household_id?: string }) {
  return client.get<PaginatedResponse<CaregiverProfile>>("/caregivers", { params })
}

export function getCaregiver(profileId: string) {
  return client.get<ApiSuccess<CaregiverProfile>>(`/caregivers/${profileId}`)
}
