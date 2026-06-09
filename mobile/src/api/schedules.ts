import { client } from "./client"
import type { ApiResponse, ApiSuccess } from "@/types/api"

export type Vaccine = {
  id: string
  code: string
  name: string
  description: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type ScheduleRule = {
  id: string
  vaccine_id: string
  dose_number: number
  recommended_age_days: number
  minimum_interval_days: number
  grace_period_days: number
  is_mandatory: boolean
  notes: string | null
  created_at: string
  updated_at: string
}

export type ComputedDose = {
  vaccine_id: string
  vaccine_code: string
  vaccine_name: string
  dose_number: number
  recommended_age_days: number
  recommended_age_label: string
  due_date: string
  status: "given" | "due" | "upcoming"
  given_on: string | null
  is_overdue: boolean
}

export function getVaccines() {
  return client.get<ApiResponse<Vaccine[]>>("/vaccines")
}

export function listScheduleRules(vaccine_id?: string) {
  return client.get<ApiSuccess<ScheduleRule[]>>("/schedules", {
    params: vaccine_id ? { vaccine_id } : undefined,
  })
}

export function computeSchedule(childId: string) {
  return client.get<ApiSuccess<ComputedDose[]>>("/schedules/compute", {
    params: { child_id: childId },
  })
}
