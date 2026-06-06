import { z } from "zod";

export const createCaregiverSchema = z.object({
  profile_id: z.string().uuid(),
  household_id: z.string().uuid().nullish(),
  emergency_contact_name: z.string().max(255).nullish(),
  emergency_contact_phone: z.string().max(50).nullish(),
  preferred_language: z.string().max(50).nullish(),
  notes: z.string().max(1000).nullish(),
});

export const updateCaregiverSchema = z.object({
  household_id: z.string().uuid().nullish(),
  emergency_contact_name: z.string().max(255).nullish(),
  emergency_contact_phone: z.string().max(50).nullish(),
  preferred_language: z.string().max(50).nullish(),
  notes: z.string().max(1000).nullish(),
});

export const listCaregiversQuerySchema = z.object({
  page: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 20)),
  household_id: z.string().uuid().optional(),
  q: z.string().optional(),
});
