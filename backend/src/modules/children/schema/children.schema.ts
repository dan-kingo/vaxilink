import { z } from "zod";

const geoId = z.string().uuid();

export const createChildSchema = z.object({
  caregiver_profile_id: z.string().uuid().nullish(),
  household_id: z.string().uuid().nullish(),
  region_id: geoId,
  zone_id: geoId,
  woreda_id: geoId,
  kebele_id: geoId,
  first_name: z.string().min(1).max(255),
  last_name: z.string().max(255).nullish(),
  sex: z.enum(["male", "female", "other"]),
  date_of_birth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD"),
  birth_facility_id: z.string().uuid().nullish(),
  registration_source: z.enum(["mobile", "web", "migration"]).optional().default("mobile"),
  photo_url: z.string().max(500).nullish(),
});

export const updateChildSchema = z.object({
  first_name: z.string().min(1).max(255).optional(),
  last_name: z.string().max(255).nullish(),
  household_id: z.string().uuid().nullish(),
  photo_url: z.string().max(500).nullish(),
  is_active: z.boolean().optional(),
  // Reassignment (e.g. household transfer) — restricted to HEW/admin in the
  // controller, validated against an existing caregiver profile in the service.
  caregiver_profile_id: z.string().uuid().optional(),
});

export const listChildrenQuerySchema = z.object({
  page: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 10)),
  caregiver_profile_id: z.string().uuid().optional(),
  region_id: geoId.optional(),
  zone_id: geoId.optional(),
  woreda_id: geoId.optional(),
  kebele_id: geoId.optional(),
});
