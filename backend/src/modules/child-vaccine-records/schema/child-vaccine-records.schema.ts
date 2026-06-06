import { z } from "zod";

export const createVaccineRecordSchema = z.object({
  child_id: z.string().uuid(),
  vaccine_id: z.string().uuid(),
  dose_number: z.number().int().min(1),
  administered_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD"),
  facility_id: z.string().uuid().nullish(),
  batch_number: z.string().max(100).nullish(),
  notes: z.string().max(1000).nullish(),
  source: z.enum(["offline", "web", "sync"]).optional().default("web"),
});

export const listVaccineRecordsQuerySchema = z.object({
  child_id: z.string().uuid(),
});
