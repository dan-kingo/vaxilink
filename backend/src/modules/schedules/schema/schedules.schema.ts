import { z } from "zod";

export const createScheduleRuleSchema = z.object({
  vaccine_id: z.string().uuid(),
  dose_number: z.number().int().min(1),
  recommended_age_days: z.number().int().min(0),
  minimum_interval_days: z.number().int().min(0).optional().default(0),
  grace_period_days: z.number().int().min(0).optional().default(0),
  is_mandatory: z.boolean().optional().default(true),
  notes: z.string().max(500).nullish(),
});

export const updateScheduleRuleSchema = z.object({
  recommended_age_days: z.number().int().min(0).optional(),
  minimum_interval_days: z.number().int().min(0).optional(),
  grace_period_days: z.number().int().min(0).optional(),
  is_mandatory: z.boolean().optional(),
  notes: z.string().max(500).nullish(),
});

export const computeScheduleQuerySchema = z.object({
  child_id: z.string().uuid(),
});

export const listScheduleRulesQuerySchema = z.object({
  vaccine_id: z.string().uuid().optional(),
});
