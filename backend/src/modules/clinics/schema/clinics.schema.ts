import { z } from "zod";

export const createClinicSchema = z.object({
  name: z.string().min(1).max(255),
  region: z.string().min(1).max(255),
  zone: z.string().min(1).max(255),
  woreda: z.string().min(1).max(255),
  facility_type: z.string().max(100).nullish(),
  latitude: z.number().min(-90).max(90).nullish(),
  longitude: z.number().min(-180).max(180).nullish(),
});

export const updateClinicSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  region: z.string().min(1).max(255).optional(),
  zone: z.string().min(1).max(255).optional(),
  woreda: z.string().min(1).max(255).optional(),
  facility_type: z.string().max(100).nullish(),
  latitude: z.number().min(-90).max(90).nullish(),
  longitude: z.number().min(-180).max(180).nullish(),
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
  region: z.string().optional(),
  zone: z.string().optional(),
  woreda: z.string().optional(),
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
