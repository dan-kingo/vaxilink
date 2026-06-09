import { z } from "zod";

export const updateProfileSchema = z.object({
  full_name: z.string().min(2).optional(),
  phone: z.string().min(6).nullable().optional(),
  avatar_url: z.string().url().nullable().optional(),
  region_id: z.string().uuid().optional(),
  zone_id: z.string().uuid().optional(),
  woreda_id: z.string().uuid().optional(),
  kebele_id: z.string().uuid().optional(),
});

export const adminUpdateProfileSchema = z.object({
  full_name: z.string().min(2).optional(),
  phone: z.string().min(6).nullable().optional(),
  avatar_url: z.string().url().nullable().optional(),
  role: z.enum(["caregiver", "hew", "admin"]).optional(),
  is_active: z.boolean().optional(),
  region_id: z.string().uuid().optional(),
  zone_id: z.string().uuid().optional(),
  woreda_id: z.string().uuid().optional(),
  kebele_id: z.string().uuid().optional(),
});

export const updateMeCaregiverSchema = z.object({
  emergency_contact_name: z.string().max(255).nullish(),
  emergency_contact_phone: z.string().max(50).nullish(),
  preferred_language: z.string().max(50).nullish(),
  notes: z.string().max(1000).nullish(),
});

export const updateMeHewSchema = z.object({
  employee_code: z.string().min(1).max(50).optional(),
  supervisor_name: z.string().max(255).nullish(),
  notes: z.string().max(1000).nullish(),
});

export const createMyHouseholdSchema = z.object({
  address_line: z.string().max(255).nullable().optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
});

export const listProfilesQuerySchema = z.object({
  role: z.enum(["caregiver", "hew", "admin"]).optional(),
  is_active: z
    .string()
    .optional()
    .transform((val) => {
      if (val === "true") return true;
      if (val === "false") return false;
      return undefined;
    }),
  q: z.string().optional(),
  page: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 10)),
  region_id: z.string().uuid().optional(),
  zone_id: z.string().uuid().optional(),
  woreda_id: z.string().uuid().optional(),
  kebele_id: z.string().uuid().optional(),
});
