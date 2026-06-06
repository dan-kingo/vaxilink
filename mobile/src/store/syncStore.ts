import { create } from "zustand"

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
}

function generateId() {
  return `local_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

export const useSyncStore = create<SyncState & SyncActions>((set) => ({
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
}))
