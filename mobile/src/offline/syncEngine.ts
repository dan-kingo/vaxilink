import { useSyncStore, type SyncQueueItem } from "@/store/syncStore"
import { useNetworkStore } from "@/store/networkStore"
import { postSync, type SyncChanges, type SyncEntity } from "@/api/sync"
import { reconcile } from "./reconcile"

/** Entities the backend /sync endpoint accepts. Other queue items are skipped. */
const SUPPORTED: SyncEntity[] = ["children", "vaccine_records", "follow_ups", "home_visits"]
const MAX_RETRY = 5

// Single-flight guard: a reconnect event and a post-enqueue trigger can both
// fire flushQueue at once; only one POST /sync may be in flight.
let flushing = false
let retryAttempt = 0
let retryTimer: ReturnType<typeof setTimeout> | null = null

function isSupported(entity: string): entity is SyncEntity {
  return (SUPPORTED as string[]).includes(entity)
}

function groupChanges(items: SyncQueueItem[]): SyncChanges {
  const changes: SyncChanges = {}
  for (const item of items) {
    if (!isSupported(item.entity)) continue
    const list = (changes[item.entity] ??= [])
    list.push({
      local_id: item.localId ?? item.id,
      data: (item.payload ?? {}) as Record<string, unknown>,
    })
  }
  return changes
}

/**
 * Flushes all pending create/update items to POST /sync, reconciles the
 * returned id mappings, and clears completed items. No-op when offline, already
 * syncing, or the queue has nothing eligible. Safe to call repeatedly.
 */
export async function flushQueue(): Promise<void> {
  const store = useSyncStore.getState()
  const net = useNetworkStore.getState()

  if (flushing || store.isSyncing) return
  if (!net.isConnected) return

  const pending = store.queue.filter(
    (i) => i.status === "pending" && isSupported(i.entity) && i.action !== "delete",
  )
  if (pending.length === 0) return

  flushing = true
  store.setSyncing(true)
  pending.forEach((i) => store.markInFlight(i.id))

  try {
    const res = await postSync({
      last_synced_at: store.lastSyncAt,
      changes: groupChanges(pending),
    })
    const body = res.data
    if (!body.success) throw new Error("Sync rejected by server")

    reconcile(body.data)
    pending.forEach((i) => useSyncStore.getState().markCompleted(i.id))
    useSyncStore.getState().setLastSync(body.data.server_time)
    useSyncStore.getState().clearCompleted()
    retryAttempt = 0
  } catch {
    // Network/server failure: roll in-flight items back to pending so a later
    // trigger (reconnect or backoff timer) retries them. Never drop items.
    const s = useSyncStore.getState()
    s.queue.forEach((i) => {
      if (i.status === "in_flight") s.retry(i.id)
    })
    scheduleRetry()
  } finally {
    useSyncStore.getState().setSyncing(false)
    flushing = false
  }
}

function scheduleRetry(): void {
  // When offline, the reconnect handler will trigger the next flush instead.
  if (!useNetworkStore.getState().isConnected) return
  if (retryAttempt >= MAX_RETRY) {
    retryAttempt = 0
    return
  }
  if (retryTimer) clearTimeout(retryTimer)
  const delay = Math.min(30_000, 1000 * 2 ** retryAttempt)
  retryAttempt += 1
  retryTimer = setTimeout(() => {
    void flushQueue()
  }, delay)
}
