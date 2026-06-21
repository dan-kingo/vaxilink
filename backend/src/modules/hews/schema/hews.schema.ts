import { z } from "zod";

export const updateHewSchema = z.object({
  employee_code: z.string().min(1).max(50).optional(),
  supervisor_name: z.string().max(255).nullish(),
  notes: z.string().max(1000).nullish(),
});

export const createKebeleAssignmentSchema = z.object({
  kebele_id: z.string().uuid(),
  is_primary: z.boolean().optional(),
  starts_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD").optional(),
});

export const endKebeleAssignmentSchema = z.object({
  ends_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD").optional(),
});

export const createCaregiverAssignmentSchema = z.object({
  caregiver_profile_id: z.string().uuid(),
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
    .transform((val) => (val ? parseInt(val, 10) : 10)),
  q: z.string().optional(),
});
