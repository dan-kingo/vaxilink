import { client } from "./client"
import type { PaginatedResponse } from "@/types/api"

export type ActivityLogItem = {
  id: string
  type: "home_visit" | "follow_up"
  title: string
  description: string | null
  status: string
  date: string
  created_at: string
}

export function getMyActivityLog(page = 1, limit = 20) {
  return client.get<PaginatedResponse<ActivityLogItem>>("/profiles/me/activity-log", {
    params: { page, limit },
  })
}
