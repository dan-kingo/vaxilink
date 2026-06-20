import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"
import AsyncStorage from "@react-native-async-storage/async-storage"

export type SyncQueueItem = {
  id: string
  localId?: string
  entity: string
  action: "create" | "update" | "delete"
  payload: unknown
  status: "pending" | "in_flight" | "completed" | "failed"
  error?: string
  createdAt: string
}

type SyncState = {
  queue: SyncQueueItem[]
  isSyncing: boolean
  lastSyncAt: string | null
}

type SyncActions = {
  enqueue: (item: Omit<SyncQueueItem, "id" | "status" | "createdAt">) => void
  dequeue: (id: string) => void
  markInFlight: (id: string) => void
  markCompleted: (id: string) => void
  markFailed: (id: string, error: string) => void
  setSyncing: (syncing: boolean) => void
  setLastSync: (date: string) => void
  retry: (id: string) => void
  clearCompleted: () => void
  // Rewrites local child_id references in still-queued dependent items
  // (vaccine_records / follow_ups / home_visits) to their server ids once a
  // prior sync has mapped them. Keeps cross-entity links valid across flushes.
  applyChildMappings: (mapping: Record<string, string>) => void
}

const CHILD_DEPENDENT_ENTITIES = ["vaccine_records", "follow_ups", "home_visits"]

/**
 * Generates a client-side local id for a newly created entity. The `local_`
 * prefix lets the backend /sync endpoint distinguish unsynced rows from real
 * UUIDs and return a local_id -> server_id mapping for reconciliation.
 */
export function generateId() {
  return `local_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

export const useSyncStore = create<SyncState & SyncActions>()(
  persist(
    (set) => ({
      queue: [],
      isSyncing: false,
      lastSyncAt: null,

  enqueue: (item) =>
    set((state) => ({
      queue: [
        ...state.queue,
        {
          ...item,
          id: generateId(),
          status: "pending",
          createdAt: new Date().toISOString(),
        },
      ],
    })),

  dequeue: (id) =>
    set((state) => ({
      queue: state.queue.filter((item) => item.id !== id),
    })),

  markInFlight: (id) =>
    set((state) => ({
      queue: state.queue.map((item) => (item.id === id ? { ...item, status: "in_flight" as const } : item)),
    })),

  markCompleted: (id) =>
    set((state) => ({
      queue: state.queue.map((item) => (item.id === id ? { ...item, status: "completed" as const } : item)),
    })),

  markFailed: (id, error) =>
    set((state) => ({
      queue: state.queue.map((item) => (item.id === id ? { ...item, status: "failed" as const, error } : item)),
    })),

  setSyncing: (isSyncing) => set({ isSyncing }),
  setLastSync: (lastSyncAt) => set({ lastSyncAt }),

  retry: (id) =>
    set((state) => ({
      queue: state.queue.map((item) => (item.id === id ? { ...item, status: "pending" as const, error: undefined } : item)),
    })),

  clearCompleted: () =>
    set((state) => ({
      queue: state.queue.filter((item) => item.status !== "completed"),
    })),

  applyChildMappings: (mapping) =>
    set((state) => ({
      queue: state.queue.map((item) => {
        if (item.status === "completed") return item
        if (!CHILD_DEPENDENT_ENTITIES.includes(item.entity)) return item
        const payload = item.payload as Record<string, unknown> | null
        if (!payload || typeof payload !== "object") return item
        const childId = payload.child_id as string | undefined
        if (childId && mapping[childId]) {
          return { ...item, payload: { ...payload, child_id: mapping[childId] } }
        }
        return item
      }),
    })),
    }),
    {
      name: "vaxilink-sync-queue",
      storage: createJSONStorage(() => AsyncStorage),
      // Only the durable queue + last-sync cursor are persisted. isSyncing is a
      // transient run flag; if the app died mid-flush, items are left as
      // "in_flight" — reset them to "pending" on rehydrate so they re-sync.
      partialize: (state) => ({ queue: state.queue, lastSyncAt: state.lastSyncAt }),
      onRehydrateStorage: () => (state) => {
        if (!state) return
        state.isSyncing = false
        state.queue = state.queue.map((item) =>
          item.status === "in_flight" ? { ...item, status: "pending" as const } : item,
        )
      },
    },
  ),
)
