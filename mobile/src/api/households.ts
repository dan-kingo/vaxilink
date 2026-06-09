import { client } from "./client"
import type { ApiSuccess } from "@/types/api"

export type Household = {
  id: string
  household_code: string
  region_id: string
  zone_id: string
  woreda_id: string
  kebele_id: string
  address_line: string | null
  latitude: number | null
  longitude: number | null
  created_at: string
  updated_at: string
}

export type HouseholdCreate = {
  household_code: string
  region_id: string
  zone_id: string
  woreda_id: string
  kebele_id: string
  address_line?: string | null
  latitude?: number | null
  longitude?: number | null
}

export type HouseholdUpdate = {
  household_code?: string
  address_line?: string | null
  latitude?: number | null
  longitude?: number | null
}

export function getHousehold(id: string) {
  return client.get<ApiSuccess<Household>>(`/households/${id}`)
}

export function listHouseholds(params?: {
  q?: string
  page?: number
  limit?: number
  region_id?: string
  zone_id?: string
  woreda_id?: string
  kebele_id?: string
}) {
  return client.get<ApiSuccess<{ data: Household[]; total: number; page: number; limit: number }>>(
    "/households",
    { params },
  )
}

export function createHousehold(data: HouseholdCreate) {
  return client.post<ApiSuccess<Household>>("/households", data)
}

export function updateHousehold(id: string, data: HouseholdUpdate) {
  return client.put<ApiSuccess<Household>>(`/households/${id}`, data)
}

export function deleteHousehold(id: string) {
  return client.delete<ApiSuccess<{ message: string }>>(`/households/${id}`)
}
