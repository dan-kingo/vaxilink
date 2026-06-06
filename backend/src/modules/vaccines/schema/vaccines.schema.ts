import { z } from "zod";

export const createVaccineSchema = z.object({
  code: z.string().min(1).max(50),
  name: z.string().min(1).max(255),
  description: z.string().max(500).nullish(),
});

export const updateVaccineSchema = z.object({
  code: z.string().min(1).max(50).optional(),
  name: z.string().min(1).max(255).optional(),
  description: z.string().max(500).nullish(),
  is_active: z.boolean().optional(),
});
