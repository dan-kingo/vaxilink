import { z } from "zod";

const geoId = z.string().uuid();

export const createHouseholdSchema = z.object({
  household_code: z.string().min(1).max(50),
  region_id: geoId,
  zone_id: geoId,
  woreda_id: geoId,
  kebele_id: geoId,
  address_line: z.string().max(255).nullish(),
  latitude: z.number().min(-90).max(90).nullish(),
  longitude: z.number().min(-180).max(180).nullish(),
});

export const updateHouseholdSchema = z.object({
  household_code: z.string().min(1).max(50).optional(),
  address_line: z.string().max(255).nullish(),
  latitude: z.number().min(-90).max(90).nullish(),
  longitude: z.number().min(-180).max(180).nullish(),
});

export const listHouseholdsQuerySchema = z.object({
  q: z.string().optional(),
  page: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 20)),
  region_id: geoId.optional(),
  zone_id: geoId.optional(),
  woreda_id: geoId.optional(),
  kebele_id: geoId.optional(),
});
