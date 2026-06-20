import { client } from "./client"
import type { ApiSuccess, PaginatedResponse } from "@/types/api"

export type OverviewStats = {
  total_children: number
  active_children: number
  total_vaccine_records: number
  zero_dose_children: number
  pending_upcoming_reminders: number
  pending_missed_reminders: number
  total_hews: number
  total_caregivers: number
}

export type ActivityItem = {
  id: string
  title: string
  detail: string
  time: string
  tone: "primary" | "success" | "warning" | "destructive"
  icon: "child" | "hew" | "coverage" | "alert"
}

export type ZeroDoseChild = {
  id: string
  first_name: string
  last_name: string | null
  sex: string
  date_of_birth: string
  age_months: number
  caregiver_name: string | null
  caregiver_phone: string | null
  kebele_name: string | null
  woreda_name: string | null
  zone_name: string | null
  region_name: string | null
}

export type DefaulterChild = {
  id: string
  first_name: string
  last_name: string | null
  date_of_birth: string
  age_months: number
  missed_vaccine: string
  missed_dose_number: number
  days_overdue: number
  caregiver_name: string | null
  caregiver_phone: string | null
  kebele_name: string | null
  woreda_name: string | null
}

type AreaScope = {
  region_id?: string
  zone_id?: string
  woreda_id?: string
  kebele_id?: string
}

export function getOverview(params: { start_date?: string; end_date?: string } = {}) {
  return client.get<ApiSuccess<OverviewStats>>("/analytics/overview", { params })
}

export function getRecentActivity(params: { limit?: number; start_date?: string; end_date?: string } = {}) {
  return client.get<ApiSuccess<ActivityItem[]>>("/analytics/recent-activity", { params })
}

export function getZeroDose(params: { page?: number; limit?: number } & AreaScope) {
  return client.get<PaginatedResponse<ZeroDoseChild>>("/analytics/zero-dose", { params })
}

export function getDefaulters(params: { page?: number; limit?: number } & Omit<AreaScope, "kebele_id">) {
  return client.get<PaginatedResponse<DefaulterChild>>("/analytics/defaulters", { params })
}
