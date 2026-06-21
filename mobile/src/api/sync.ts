import { client } from "./client"
import type { ApiSuccess } from "@/types/api"

/** Entities the backend POST /sync endpoint accepts (upsert or delete). */
export type SyncEntity = "children" | "vaccine_records" | "follow_ups" | "home_visits"

export type SyncAction = "upsert" | "delete"

export type SyncChange = {
  local_id: string
  action?: SyncAction
  data: Record<string, unknown>
}

export type SyncChanges = Partial<Record<SyncEntity, SyncChange[]>>

export type SyncRequest = {
  last_synced_at: string | null
  changes: SyncChanges
}

export type SyncMapping = Record<SyncEntity, Record<string, string>>

/** Per-item outcome the server reports for every pushed change. */
export type SyncItemStatus = "applied" | "conflict" | "rejected"

export type SyncItemResult = {
  local_id: string
  status: SyncItemStatus
  server_id?: string
  reason?: string
}

export type SyncResults = Record<SyncEntity, SyncItemResult[]>

export type SyncResponse = {
  mappings: SyncMapping
  results: SyncResults
  changes: Record<SyncEntity, Record<string, unknown>[]>
  server_time: string
}

export function postSync(body: SyncRequest) {
  return client.post<ApiSuccess<SyncResponse>>("/sync", body)
}
