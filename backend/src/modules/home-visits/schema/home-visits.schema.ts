import { z } from "zod";

export const createHomeVisitSchema = z.object({
  child_id: z.string().uuid().nullish(),
  household_id: z.string().uuid().nullish(),
  scheduled_for: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (YYYY-MM-DD)"),
  visit_purpose: z.string().min(1).max(500),
  notes: z.string().max(2000).nullish(),
  latitude: z.number().min(-90).max(90).nullish(),
  longitude: z.number().min(-180).max(180).nullish(),
});

export const updateHomeVisitSchema = z.object({
  scheduled_for: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  visit_purpose: z.string().min(1).max(500).optional(),
  status: z.enum(["planned", "completed", "missed", "cancelled"]).optional(),
  notes: z.string().max(2000).nullish(),
  latitude: z.number().min(-90).max(90).nullish(),
  longitude: z.number().min(-180).max(180).nullish(),
  completed_at: z.string().datetime().nullish(),
});

export const completeHomeVisitSchema = z.object({
  notes: z.string().max(2000).nullish(),
});

export const listHomeVisitsQuerySchema = z.object({
  page: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 20)),
  hew_profile_id: z.string().uuid().optional(),
  child_id: z.string().uuid().optional(),
  status: z.enum(["planned", "completed", "missed", "cancelled"]).optional(),
  scheduled_from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  scheduled_to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});
