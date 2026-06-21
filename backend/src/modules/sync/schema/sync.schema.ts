import { z } from "zod";

const geoId = z.string().uuid();

const childSyncPayloadSchema = z.object({
  id: z.string().uuid().optional(),
  caregiver_profile_id: z.string().uuid().nullish(),
  household_id: z.string().uuid().nullish(),
  region_id: geoId,
  zone_id: geoId,
  woreda_id: geoId,
  kebele_id: geoId,
  first_name: z.string().min(1).max(255),
  last_name: z.string().max(255).nullish(),
  sex: z.enum(["male", "female", "other"]),
  date_of_birth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  birth_facility_id: z.string().uuid().nullish(),
  registration_source: z.enum(["mobile", "web", "migration"]).optional(),
  photo_url: z.string().max(500).nullish(),
  is_active: z.boolean().optional(),
  updated_at: z.string().datetime().optional(),
});

const vaccineRecordSyncPayloadSchema = z.object({
  id: z.string().uuid().optional(),
  child_id: z.string().min(1),
  vaccine_id: z.string().uuid(),
  dose_number: z.number().int().min(1),
  administered_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  facility_id: z.string().uuid().nullish(),
  batch_number: z.string().max(100).nullish(),
  notes: z.string().max(1000).nullish(),
  source: z.enum(["offline", "web", "sync"]).optional(),
  updated_at: z.string().datetime().optional(),
});

const followUpSyncPayloadSchema = z.object({
  id: z.string().uuid().optional(),
  child_id: z.string().min(1),
  hew_profile_id: z.string().uuid().nullish(),
  scheduled_for: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(["planned", "completed", "missed", "cancelled"]).optional(),
  priority_rank: z.number().int().min(0).optional(),
  notes: z.string().max(1000).nullish(),
  completed_at: z.string().datetime().nullish(),
  updated_at: z.string().datetime().optional(),
});

const homeVisitSyncPayloadSchema = z.object({
  id: z.string().uuid().optional(),
  hew_profile_id: z.string().uuid().nullish(),
  child_id: z.string().min(1).nullish(),
  household_id: z.string().uuid().nullish(),
  scheduled_for: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  visit_purpose: z.string().min(1).max(500),
  status: z.enum(["planned", "completed", "missed", "cancelled"]).optional(),
  notes: z.string().max(2000).nullish(),
  latitude: z.number().min(-90).max(90).nullish(),
  longitude: z.number().min(-180).max(180).nullish(),
  completed_at: z.string().datetime().nullish(),
  updated_at: z.string().datetime().optional(),
});

const syncChangeSchema = <T extends z.ZodTypeAny>(payloadSchema: T) =>
  z.object({
    local_id: z.string().min(1),
    action: z.enum(["upsert", "delete"]).optional(),
    data: payloadSchema,
  });

export const syncRequestSchema = z.object({
  last_synced_at: z.string().datetime().nullable(),
  changes: z.object({
    children: z.array(syncChangeSchema(childSyncPayloadSchema)).optional(),
    vaccine_records: z.array(syncChangeSchema(vaccineRecordSyncPayloadSchema)).optional(),
    follow_ups: z.array(syncChangeSchema(followUpSyncPayloadSchema)).optional(),
    home_visits: z.array(syncChangeSchema(homeVisitSyncPayloadSchema)).optional(),
  }),
});
