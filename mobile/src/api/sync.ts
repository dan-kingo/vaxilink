import { client } from "./client"
import type { ApiSuccess } from "@/types/api"

/** Entities the backend POST /sync endpoint can upsert (create/update only). */
export type SyncEntity = "children" | "vaccine_records" | "follow_ups" | "home_visits"

export type SyncChange = { local_id: string; data: Record<string, unknown> }

export type SyncChanges = Partial<Record<SyncEntity, SyncChange[]>>

export type SyncRequest = {
  last_synced_at: string | null
  changes: SyncChanges
}

export type SyncMapping = Record<SyncEntity, Record<string, string>>

export type SyncResponse = {
  mappings: SyncMapping
  changes: Record<SyncEntity, Record<string, unknown>[]>
  server_time: string
}

export function postSync(body: SyncRequest) {
  return client.post<ApiSuccess<SyncResponse>>("/sync", body)
}
