import { client } from "./client"
import type { ApiResponse, AuthProfile } from "@/types/api"

export function getMyProfile() {
  return client.get<ApiResponse<AuthProfile>>("/profiles/me")
}

export function updateMyProfile(data: {
  full_name?: string
  phone?: string | null
  avatar_url?: string
}) {
  return client.put<ApiResponse<AuthProfile>>("/profiles/me", data)
}

export function updateMyCaregiverProfile(data: {
  emergency_contact_name?: string | null
  emergency_contact_phone?: string | null
  preferred_language?: string | null
  notes?: string | null
}) {
  return client.put<ApiResponse<Record<string, unknown>>>("/profiles/me/caregiver", data)
}

export function createMyHousehold(data: {
  address_line?: string | null
  latitude?: number | null
  longitude?: number | null
}) {
  return client.post<ApiResponse<Record<string, unknown>>>("/profiles/me/household", data)
}

export function updateMyHewProfile(data: {
  employee_code?: string
  supervisor_name?: string | null
  notes?: string | null
}) {
  return client.put<ApiResponse<Record<string, unknown>>>("/profiles/me/hew", data)
}

export function getMyCaregiverProfile() {
  return client.get<ApiResponse<Record<string, unknown>>>("/caregivers/me")
}

export function getMyHewProfile() {
  return client.get<ApiResponse<Record<string, unknown>>>("/hews/me")
}
