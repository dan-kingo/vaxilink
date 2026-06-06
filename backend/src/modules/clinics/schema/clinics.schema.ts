import { z } from "zod";

const geoId = z.string().uuid();

export const createClinicSchema = z.object({
  clinic_code: z.string().max(50).nullish(),
  name: z.string().min(1).max(255),
  region_id: geoId,
  zone_id: geoId,
  woreda_id: geoId,
  kebele_id: geoId,
  address_line: z.string().max(255).nullish(),
  latitude: z.number().min(-90).max(90).nullish(),
  longitude: z.number().min(-180).max(180).nullish(),
  phone: z.string().max(50).nullish(),
});

export const updateClinicSchema = z.object({
  clinic_code: z.string().max(50).nullish(),
  name: z.string().min(1).max(255).optional(),
  address_line: z.string().max(255).nullish(),
  latitude: z.number().min(-90).max(90).nullish(),
  longitude: z.number().min(-180).max(180).nullish(),
  phone: z.string().max(50).nullish(),
  is_active: z.boolean().optional(),
});

export const listClinicsQuerySchema = z.object({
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

export const nearbyClinicsQuerySchema = z.object({
  lat: z.string().transform((val) => parseFloat(val)),
  lon: z.string().transform((val) => parseFloat(val)),
  radius_km: z
    .string()
    .optional()
    .transform((val) => (val ? parseFloat(val) : 10)),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 20)),
});
