import { z } from "zod";

const geoId = z.string().uuid();

export const coverageQuerySchema = z.object({
  level: z.enum(["region", "zone", "woreda", "kebele"]).default("region"),
  parent_id: geoId.optional(),
});

export const zeroDoseQuerySchema = z.object({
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

export const defaulterQuerySchema = z.object({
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
});

export const heatmapQuerySchema = z.object({
  region_id: z.string().uuid().optional(),
  zone_id: z.string().uuid().optional(),
  woreda_id: z.string().uuid().optional(),
});

export const sseQuerySchema = z.object({
  channels: z
    .string()
    .optional()
    .transform((val) => (val ? val.split(",") : ["*"])),
});
