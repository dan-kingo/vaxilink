import { client } from "./client"
import type { ApiSuccess } from "@/types/api"

export type ChildVaccineRecord = {
  id: string
  child_id: string
  vaccine_id: string
  dose_number: number
  administered_on: string
  recorded_by_profile_id: string | null
  facility_id: string | null
  batch_number: string | null
  notes: string | null
  source: "offline" | "web" | "sync"
  created_at: string
  updated_at: string
}

export type VaccineRecordCreate = {
  vaccine_id: string
  dose_number: number
  administered_on: string
  facility_id?: string | null
  batch_number?: string | null
  notes?: string | null
  source?: "offline" | "web" | "sync"
}

export function listVaccineRecords(childId: string) {
  return client.get<ApiSuccess<ChildVaccineRecord[]>>(`/children/${childId}/vaccine-records`)
}

export function createVaccineRecord(childId: string, data: VaccineRecordCreate) {
  return client.post<ApiSuccess<ChildVaccineRecord>>(`/children/${childId}/vaccine-records`, data)
}
