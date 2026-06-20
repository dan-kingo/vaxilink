import { z } from "zod";

const geoId = z.string().uuid();
const dateStr = z.string().optional();

export const overviewQuerySchema = z.object({
  start_date: dateStr,
  end_date: dateStr,
});

export const coverageQuerySchema = z.object({
  level: z.enum(["region", "zone", "woreda", "kebele"]).default("region"),
  parent_id: geoId.optional(),
  start_date: dateStr,
  end_date: dateStr,
});

export const zeroDoseQuerySchema = z.object({
  page: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 10)),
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
    .transform((val) => (val ? parseInt(val, 10) : 10)),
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

export const coverageTrendQuerySchema = z.object({
  period: z.enum(["monthly", "quarterly", "yearly"]).default("monthly"),
  start_date: dateStr,
  end_date: dateStr,
  region_id: geoId.optional(),
  zone_id: geoId.optional(),
  woreda_id: geoId.optional(),
});

export const activityQuerySchema = z.object({
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 10)),
  start_date: dateStr,
  end_date: dateStr,
});
