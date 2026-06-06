import { z } from "zod";

export const registerPushTokenSchema = z.object({
  token: z.string().min(1),
  platform: z.string().optional().default("unknown"),
});

export const unregisterPushTokenSchema = z.object({
  token: z.string().min(1),
});

export const listNotificationsQuerySchema = z.object({
  page: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 20)),
});
