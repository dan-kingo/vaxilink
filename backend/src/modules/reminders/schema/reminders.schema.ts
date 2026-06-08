import { z } from "zod";

export const createReminderSchema = z.object({
  child_id: z.string().uuid(),
  vaccine_id: z.string().uuid().nullish(),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (YYYY-MM-DD)"),
  reminder_type: z.enum(["upcoming", "missed", "follow_up"]),
  channel: z.enum(["push", "sms", "email"]).optional().default("push"),
  payload: z.record(z.string(), z.unknown()).optional().default({}),
});

export const updateReminderSchema = z.object({
  status: z.enum(["pending", "sent", "failed", "cancelled"]).optional(),
  sent_at: z.string().datetime().nullish(),
  payload: z.record(z.string(), z.unknown()).optional(),
});

export const listRemindersQuerySchema = z.object({
  page: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 10)),
  child_id: z.string().uuid().optional(),
  status: z.enum(["pending", "sent", "failed", "cancelled"]).optional(),
  reminder_type: z.enum(["upcoming", "missed", "follow_up"]).optional(),
});
