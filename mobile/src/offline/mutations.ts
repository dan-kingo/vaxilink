import { useNetworkStore } from "@/store/networkStore"
import { useSyncStore } from "@/store/syncStore"
import { flushQueue } from "./syncEngine"
import type { SyncEntity } from "@/api/sync"

/**
 * Detects errors that mean "the request never reached the server" — the only
 * case where falling back to the offline queue is correct. Mirrors the messages
 * produced by normalizeError() in src/api/client.ts. Real 4xx/5xx responses
 * (which carry a server message) are NOT treated as offline and rethrow.
 */
function isNetworkError(error: unknown): boolean {
  const e = error as { error?: string; code?: string; response?: unknown } | null
  if (!e || typeof e !== "object") return false
  if (e.code === "ECONNABORTED") return true
  const msg = (e.error ?? "").toLowerCase()
  return (
    msg.includes("network error") ||
    msg.includes("timed out") ||
    msg.includes("check your connection")
  )
}

type WriteOptions<T> = {
  entity: SyncEntity
  action: "create" | "update"
  /** Local id for new rows (used as the /sync local_id and the optimistic id). */
  localId: string
  /** Payload matching the backend /sync schema for this entity. */
  payload: Record<string, unknown>
  /** The live network call (resolves to the unwrapped server entity). */
  request: () => Promise<T>
  /** Optimistic value returned when the write is queued offline. */
  optimistic: () => T
  /**
   * Skip the network attempt and queue unconditionally. Use when the request
   * depends on a parent that itself only exists locally (e.g. a vaccine record
   * for a child registered offline) — sync resolves the link via id mappings.
   */
  forceQueue?: boolean
}

/**
 * Write-behind helper: online, it performs the request and opportunistically
 * drains any backlog; if the request fails purely due to connectivity, or the
 * device is offline up front, it enqueues the change and returns an optimistic
 * value. Unsynced changes are never dropped.
 */
export async function offlineWrite<T>(opts: WriteOptions<T>): Promise<T> {
  const enqueueAndReturn = (): T => {
    useSyncStore.getState().enqueue({
      entity: opts.entity,
      action: opts.action,
      localId: opts.localId,
      payload: opts.payload,
    })
    return opts.optimistic()
  }

  if (opts.forceQueue || !useNetworkStore.getState().isConnected) {
    return enqueueAndReturn()
  }

  try {
    const result = await opts.request()
    // Drain any items queued during a prior offline spell.
    void flushQueue()
    return result
  } catch (error) {
    if (isNetworkError(error)) return enqueueAndReturn()
    throw error
  }
}

type DeleteOptions = {
  entity: SyncEntity
  /** local_id echoed back in the server's per-item result. */
  localId: string
  /**
   * Payload identifying the row to delete. Must carry enough to satisfy the
   * /sync schema for the entity (notably the server `id`, and for vaccine
   * records the child/vaccine/dose tuple) so the server can resolve the target.
   */
  payload: Record<string, unknown>
  /** The live delete call. */
  request: () => Promise<void>
}

/**
 * Delete-behind helper: online, it performs the delete and drains the backlog;
 * if the device is offline (or the request fails purely on connectivity), the
 * delete is queued as a `delete` action and propagated on the next sync. The
 * backend soft-deletes (children → inactive, visits → cancelled) so history is
 * preserved. Unsynced deletes are never dropped.
 */
export async function offlineDelete(opts: DeleteOptions): Promise<void> {
  const enqueue = (): void => {
    useSyncStore.getState().enqueue({
      entity: opts.entity,
      action: "delete",
      localId: opts.localId,
      payload: opts.payload,
    })
  }

  if (!useNetworkStore.getState().isConnected) {
    enqueue()
    return
  }

  try {
    await opts.request()
    void flushQueue()
  } catch (error) {
    if (isNetworkError(error)) {
      enqueue()
      return
    }
    throw error
  }
}
