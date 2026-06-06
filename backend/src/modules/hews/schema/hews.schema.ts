import { z } from "zod";

export const createHewSchema = z.object({
  profile_id: z.string().uuid(),
  employee_code: z.string().min(1).max(50),
  supervisor_name: z.string().max(255).nullish(),
  notes: z.string().max(1000).nullish(),
});

export const updateHewSchema = z.object({
  employee_code: z.string().min(1).max(50).optional(),
  supervisor_name: z.string().max(255).nullish(),
  notes: z.string().max(1000).nullish(),
});

export const listHewsQuerySchema = z.object({
  page: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 20)),
  q: z.string().optional(),
});

export const createKebeleAssignmentSchema = z.object({
  kebele_id: z.string().uuid(),
  is_primary: z.boolean().optional().default(true),
  starts_on: z.string().optional(),
  ends_on: z.string().nullish(),
});

export const updateKebeleAssignmentSchema = z.object({
  is_primary: z.boolean().optional(),
  ends_on: z.string().nullish(),
});

export const createCaregiverAssignmentSchema = z.object({
  caregiver_profile_id: z.string().uuid(),
  notes: z.string().max(1000).nullish(),
});

export const updateCaregiverAssignmentSchema = z.object({
  status: z.enum(["active", "inactive", "transferred"]).optional(),
  notes: z.string().max(1000).nullish(),
});
