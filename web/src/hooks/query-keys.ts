// Centralized TanStack Query keys for cache management & invalidation.
export const queryKeys = {
  auth: { me: ["auth", "me"] as const },

  analytics: {
    all: ["analytics"] as const,
    overview: ["analytics", "overview"] as const,
    coverage: (params?: unknown) => ["analytics", "coverage", params] as const,
    zeroDose: (params?: unknown) => ["analytics", "zero-dose", params] as const,
    defaulters: (params?: unknown) => ["analytics", "defaulters", params] as const,
    areaTree: ["analytics", "area-tree"] as const,
    heatmap: (params?: unknown) => ["analytics", "heatmap", params] as const,
    coverageTrend: (params?: unknown) => ["analytics", "coverage-trend", params] as const,
    recentActivity: (params?: unknown) => ["analytics", "recent-activity", params] as const,
  },

  locations: {
    regions: ["locations", "regions"] as const,
    zones: (params?: unknown) => ["locations", "zones", params] as const,
    woredas: (params?: unknown) => ["locations", "woredas", params] as const,
    kebeles: (params?: unknown) => ["locations", "kebeles", params] as const,
  },

  vaccines: {
    all: ["vaccines"] as const,
    list: ["vaccines", "list"] as const,
    detail: (id: string) => ["vaccines", "detail", id] as const,
  },

  schedules: {
    all: ["schedules"] as const,
    list: (vaccineId?: string) => ["schedules", "list", vaccineId ?? null] as const,
    detail: (id: string) => ["schedules", "detail", id] as const,
    compute: (childId: string) => ["schedules", "compute", childId] as const,
  },

  clinics: {
    all: ["clinics"] as const,
    list: (params?: unknown) => ["clinics", "list", params] as const,
    detail: (id: string) => ["clinics", "detail", id] as const,
  },

  profiles: {
    all: ["profiles"] as const,
    me: ["profiles", "me"] as const,
    list: (params?: unknown) => ["profiles", "list", params] as const,
    detail: (id: string) => ["profiles", "detail", id] as const,
  },

  hews: {
    all: ["hews"] as const,
    list: (params?: unknown) => ["hews", "list", params] as const,
    detail: (id: string) => ["hews", "detail", id] as const,
    kebeleAssignments: (id: string) => ["hews", id, "kebele-assignments"] as const,
    caregiverAssignments: (id: string) => ["hews", id, "caregiver-assignments"] as const,
  },

  caregivers: {
    all: ["caregivers"] as const,
    list: (params?: unknown) => ["caregivers", "list", params] as const,
    detail: (id: string) => ["caregivers", "detail", id] as const,
  },

  children: {
    all: ["children"] as const,
    list: (params?: unknown) => ["children", "list", params] as const,
    detail: (id: string) => ["children", "detail", id] as const,
    vaccineRecords: (childId: string) => ["children", childId, "vaccine-records"] as const,
  },

  households: {
    all: ["households"] as const,
    list: (params?: unknown) => ["households", "list", params] as const,
    detail: (id: string) => ["households", "detail", id] as const,
  },

  homeVisits: {
    all: ["home-visits"] as const,
    list: (params?: unknown) => ["home-visits", "list", params] as const,
    detail: (id: string) => ["home-visits", "detail", id] as const,
  },

  reminders: {
    all: ["reminders"] as const,
    list: (params?: unknown) => ["reminders", "list", params] as const,
    detail: (id: string) => ["reminders", "detail", id] as const,
  },

  followUps: {
    all: ["follow-ups"] as const,
    list: (params?: unknown) => ["follow-ups", "list", params] as const,
    detail: (id: string) => ["follow-ups", "detail", id] as const,
  },

  content: {
    all: ["educational-content"] as const,
    list: (params?: unknown) => ["educational-content", "list", params] as const,
    detail: (id: string) => ["educational-content", "detail", id] as const,
    stats: (params?: unknown) => ["educational-content", "stats", params] as const,
  },

  feedback: {
    all: ["feedback"] as const,
    list: (params?: unknown) => ["feedback", "list", params] as const,
    detail: (id: string) => ["feedback", "detail", id] as const,
    stats: (params?: unknown) => ["feedback", "stats", params] as const,
  },

  notifications: {
    all: ["notifications"] as const,
    list: (params?: unknown) => ["notifications", "list", params] as const,
    stats: (params?: unknown) => ["notifications", "stats", params] as const,
    unreadCount: ["notifications", "unread-count"] as const,
  },
};
