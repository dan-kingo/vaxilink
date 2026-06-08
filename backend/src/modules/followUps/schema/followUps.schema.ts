import { z } from "zod";

export const createFollowUpSchema = z.object({
  child_id: z.string().uuid(),
  hew_profile_id: z.string().uuid().nullish(),
  scheduled_for: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (YYYY-MM-DD)"),
  priority_rank: z.number().int().min(0).optional().default(0),
  notes: z.string().max(1000).nullish(),
});

export const updateFollowUpSchema = z.object({
  scheduled_for: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (YYYY-MM-DD)").optional(),
  status: z.enum(["planned", "completed", "missed", "cancelled"]).optional(),
  priority_rank: z.number().int().min(0).optional(),
  notes: z.string().max(1000).nullish(),
  completed_at: z.string().datetime().nullish(),
});

export const listFollowUpsQuerySchema = z.object({
  page: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 10)),
  child_id: z.string().uuid().optional(),
  hew_profile_id: z.string().uuid().optional(),
  status: z.enum(["planned", "completed", "missed", "cancelled"]).optional(),
});
