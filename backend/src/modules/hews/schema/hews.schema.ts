import { z } from "zod";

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
