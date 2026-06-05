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
    .transform((val) => (val ? parseInt(val, 10) : 20)),
  region_id: z.string().uuid().optional(),
  zone_id: z.string().uuid().optional(),
  woreda_id: z.string().uuid().optional(),
  kebele_id: z.string().uuid().optional(),
});
