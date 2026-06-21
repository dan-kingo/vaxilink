import { useSyncStore } from "@/store/syncStore"
import { queryClient } from "@/lib/queryClient"
import type { SyncEntity, SyncResponse } from "@/api/sync"

/**
 * Applies a /sync response to local state:
 *  1. Rewrites still-queued child_id references to their new server ids so a
 *     child + its records enqueued across separate flushes stay linked.
 *  2. Invalidates the TanStack Query caches for entities the server touched so
 *     screens refetch authoritative data (reads are online-only).
 */
export function reconcile(res: SyncResponse): void {
  if (Object.keys(res.mappings.children).length > 0) {
    useSyncStore.getState().applyChildMappings(res.mappings.children)
  }
  invalidateAffected(res)
}

function touched(res: SyncResponse, entity: SyncEntity): boolean {
  return (
    Object.keys(res.mappings[entity]).length > 0 ||
    res.changes[entity].length > 0 ||
    (res.results[entity]?.length ?? 0) > 0
  )
}

function invalidateAffected(res: SyncResponse): void {
  if (touched(res, "children")) {
    queryClient.invalidateQueries({ queryKey: ["my-children"] })
    queryClient.invalidateQueries({ queryKey: ["children"] })
  }
  if (touched(res, "vaccine_records")) {
    queryClient.invalidateQueries({ queryKey: ["vaccine-records"] })
    queryClient.invalidateQueries({ queryKey: ["immunization-card"] })
  }
  if (touched(res, "follow_ups")) {
    queryClient.invalidateQueries({ queryKey: ["follow-ups"] })
  }
  if (touched(res, "home_visits")) {
    queryClient.invalidateQueries({ queryKey: ["home-visits"] })
  }
}
