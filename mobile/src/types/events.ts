export const SSE_CHANNELS = {
  VACCINATIONS: "vaccinations",
  REMINDERS: "reminders",
  NOTIFICATIONS: "notifications",
  FOLLOW_UPS: "follow-ups",
  SYNC: "sync",
  PROFILE: "profile",
} as const

export type SseChannel = (typeof SSE_CHANNELS)[keyof typeof SSE_CHANNELS]

export type SseEventPayloads = {
  "child.created": { childId: string; caregiverId: string; regionId: string }
  "child.updated": { childId: string }
  "vaccine-record.created": { childId: string; recordId: string }
  "vaccine-record.updated": { childId: string; recordId: string }
  "reminder.created": { reminderId: string; childId: string }
  "reminder.updated": { reminderId: string }
  "reminder.deleted": { reminderId: string }
  "notification.new": { notificationId: string; title: string; body: string }
  "follow-up.created": { followUpId: string; childId: string }
  "follow-up.completed": { followUpId: string; childId: string }
  "sync.completed": { status: "success" | "partial" | "failed"; syncedCount: number }
  "profile.updated": { profileId: string }
  connected: { channels: string[] }
}

export type SseEventName = keyof SseEventPayloads

export type SseEvent<T extends SseEventName = SseEventName> = {
  event: T
  data: SseEventPayloads[T]
}
