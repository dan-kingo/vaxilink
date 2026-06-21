import { client } from "./client"
import type { ApiResponse, PaginatedResponse } from "@/types/api"

export type HewKebeleAssignment = {
  id: string
  hew_profile_id: string
  kebele_id: string
  kebele_name: string | null
  is_primary: boolean
  starts_on: string
  ends_on: string | null
  created_at: string
  updated_at: string
}

export type HewCaregiverAssignment = {
  id: string
  hew_profile_id: string
  caregiver_profile_id: string
  caregiver_name: string | null
  assigned_by_profile_id: string | null
  status: "active" | "inactive" | "transferred"
  assigned_at: string
  notes: string | null
  created_at: string
  updated_at: string
}

export function getMyKebeleAssignments() {
  return client.get<ApiResponse<HewKebeleAssignment[]>>("/profiles/me/kebele-assignments")
}

export function getMyCaregiverAssignments() {
  return client.get<ApiResponse<HewCaregiverAssignment[]>>("/profiles/me/caregiver-assignments")
}
