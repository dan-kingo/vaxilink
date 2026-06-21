export type SyncEntity =
  | "children"
  | "vaccine_records"
  | "follow_ups"
  | "reminders";

/** Whether a queued change creates/updates a row or removes it. */
export type SyncAction = "upsert" | "delete";

export type SyncChange<T> = {
  local_id: string;
  action?: SyncAction | undefined;
  data: T;
};

/** Outcome of applying a single queued change, reported back per local_id. */
export type SyncItemStatus = "applied" | "conflict" | "rejected";

export type SyncItemResult = {
  local_id: string;
  status: SyncItemStatus;
  /** Server id of the affected row (present for applied/conflict). */
  server_id?: string | undefined;
  /** Human-readable reason for a conflict/rejection. */
  reason?: string | undefined;
};

export type SyncResults = {
  children: SyncItemResult[];
  vaccine_records: SyncItemResult[];
  follow_ups: SyncItemResult[];
  home_visits: SyncItemResult[];
};

export type SyncChanges = {
  children?: SyncChange<ChildSyncPayload>[] | undefined;
  vaccine_records?: SyncChange<VaccineRecordSyncPayload>[] | undefined;
  follow_ups?: SyncChange<FollowUpSyncPayload>[] | undefined;
  home_visits?: SyncChange<HomeVisitSyncPayload>[] | undefined;
};

export type SyncRequest = {
  last_synced_at: string | null;
  changes: SyncChanges;
};

export type SyncMapping = {
  children: Record<string, string>;
  vaccine_records: Record<string, string>;
  follow_ups: Record<string, string>;
  home_visits: Record<string, string>;
};

export type SyncResponse = {
  mappings: SyncMapping;
  /** Per-item outcome for every change the client pushed, keyed by entity. */
  results: SyncResults;
  changes: {
    children: Record<string, unknown>[];
    vaccine_records: Record<string, unknown>[];
    follow_ups: Record<string, unknown>[];
    home_visits: Record<string, unknown>[];
  };
  server_time: string;
};

export type ChildSyncPayload = {
  id?: string | undefined;
  caregiver_profile_id?: string | null | undefined;
  household_id?: string | null | undefined;
  region_id: string;
  zone_id: string;
  woreda_id: string;
  kebele_id: string;
  first_name: string;
  last_name?: string | null | undefined;
  sex: "male" | "female" | "other";
  date_of_birth: string;
  birth_facility_id?: string | null | undefined;
  registration_source?: "mobile" | "web" | "migration" | undefined;
  photo_url?: string | null | undefined;
  is_active?: boolean | undefined;
  updated_at?: string | undefined;
};

export type VaccineRecordSyncPayload = {
  id?: string | undefined;
  child_id: string;
  vaccine_id: string;
  dose_number: number;
  administered_on: string;
  recorded_by_profile_id?: string | null | undefined;
  facility_id?: string | null | undefined;
  batch_number?: string | null | undefined;
  notes?: string | null | undefined;
  source?: "offline" | "web" | "sync" | undefined;
  updated_at?: string | undefined;
};

export type FollowUpSyncPayload = {
  id?: string | undefined;
  child_id: string;
  hew_profile_id?: string | null | undefined;
  scheduled_for: string;
  status?: "planned" | "completed" | "missed" | "cancelled" | undefined;
  priority_rank?: number | undefined;
  notes?: string | null | undefined;
  completed_at?: string | null | undefined;
  updated_at?: string | undefined;
};

export type HomeVisitSyncPayload = {
  id?: string | undefined;
  hew_profile_id?: string | null | undefined;
  child_id?: string | null | undefined;
  household_id?: string | null | undefined;
  scheduled_for: string;
  visit_purpose: string;
  status?: "planned" | "completed" | "missed" | "cancelled" | undefined;
  notes?: string | null | undefined;
  latitude?: number | null | undefined;
  longitude?: number | null | undefined;
  completed_at?: string | null | undefined;
  updated_at?: string | undefined;
};
