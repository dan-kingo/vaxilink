import { z } from "zod";

export const registerPushTokenSchema = z.object({
  token: z.string().min(1),
  platform: z.string().optional().default("unknown"),
});

export const unregisterPushTokenSchema = z.object({
  token: z.string().min(1),
});

const toInt = (fallback: number) =>
  z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : fallback));

export const notificationCategorySchema = z.enum([
  "coverage",
  "zero_dose",
  "feedback",
  "system",
]);

export const notificationPrioritySchema = z.enum(["high", "medium", "low"]);

export const listNotificationsQuerySchema = z.object({
  page: toInt(1),
  limit: toInt(10),
  category: notificationCategorySchema.optional(),
  priority: notificationPrioritySchema.optional(),
  read: z.enum(["all", "read", "unread"]).optional().default("all"),
  resolved: z.enum(["all", "resolved", "unresolved"]).optional().default("all"),
  sort: z.enum(["newest", "oldest", "priority"]).optional().default("newest"),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
});

export const notificationStatsQuerySchema = z.object({
  start_date: z.string().optional(),
  end_date: z.string().optional(),
});

export type ListNotificationsQuery = z.infer<typeof listNotificationsQuerySchema>;
export type NotificationStatsQuery = z.infer<typeof notificationStatsQuerySchema>;
