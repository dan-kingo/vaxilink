import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import type {
  SyncRequest,
  SyncResponse,
  SyncMapping,
  SyncChange,
  ChildSyncPayload,
  VaccineRecordSyncPayload,
  FollowUpSyncPayload,
  HomeVisitSyncPayload,
} from "../types/sync.types.js";

const supabase = getSupabaseClient();

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isServerId(id: string): boolean {
  return UUID_REGEX.test(id);
}

async function findExisting(serverId: string, table: string): Promise<Record<string, unknown> | null> {
  const { data } = await supabase
    .from(table)
    .select("*")
    .eq("id", serverId)
    .maybeSingle();
  return data;
}

function clientWins(clientUpdatedAt: string | undefined, serverRecord: Record<string, unknown>): boolean {
  if (!clientUpdatedAt) return true;
  const serverUpdatedAt = serverRecord.updated_at as string | undefined;
  if (!serverUpdatedAt) return true;
  return new Date(clientUpdatedAt).getTime() > new Date(serverUpdatedAt).getTime();
}

// --- Children sync ---

async function syncChildren(
  changes: SyncChange<ChildSyncPayload>[] | undefined,
  profileId: string,
  mappings: SyncMapping,
): Promise<void> {
  if (!changes || changes.length === 0) return;

  const childrenSelect =
    "id, caregiver_profile_id, household_id, region_id, zone_id, woreda_id, kebele_id, first_name, last_name, sex, date_of_birth, birth_facility_id, registration_source, photo_url, is_active, created_by_profile_id, created_at, updated_at";

  for (const change of changes) {
    const { local_id, data } = change;

    try {
      const serverId: string | null = data.id && isServerId(data.id) ? data.id : null;

      if (serverId) {
        const existing = await findExisting(serverId, "children");
        if (existing) {
          if (clientWins(data.updated_at, existing)) {
            const payload: Record<string, unknown> = {};
            if (data.first_name !== undefined) payload.first_name = data.first_name;
            if (data.last_name !== undefined) payload.last_name = data.last_name;
            if (data.caregiver_profile_id !== undefined) payload.caregiver_profile_id = data.caregiver_profile_id;
            if (data.household_id !== undefined) payload.household_id = data.household_id;
            if (data.photo_url !== undefined) payload.photo_url = data.photo_url;
            if (data.is_active !== undefined) payload.is_active = data.is_active;

            if (Object.keys(payload).length > 0) {
              await supabase.from("children").update(payload).eq("id", serverId);
            }
          }
          mappings.children[local_id] = serverId;
        } else {
          const insertPayload: Record<string, unknown> = {
            id: serverId,
            caregiver_profile_id: data.caregiver_profile_id ?? null,
            household_id: data.household_id ?? null,
            region_id: data.region_id,
            zone_id: data.zone_id,
            woreda_id: data.woreda_id,
            kebele_id: data.kebele_id,
            first_name: data.first_name,
            last_name: data.last_name ?? null,
            sex: data.sex,
            date_of_birth: data.date_of_birth,
            birth_facility_id: data.birth_facility_id ?? null,
            registration_source: data.registration_source ?? "mobile",
            photo_url: data.photo_url ?? null,
            created_by_profile_id: profileId,
            is_active: data.is_active ?? true,
          };

          const { error } = await supabase.from("children").insert(insertPayload);
          if (!error) mappings.children[local_id] = serverId;
        }
      } else {
        const { data: newChild, error } = await supabase
          .from("children")
          .insert({
            caregiver_profile_id: data.caregiver_profile_id ?? null,
            household_id: data.household_id ?? null,
            region_id: data.region_id,
            zone_id: data.zone_id,
            woreda_id: data.woreda_id,
            kebele_id: data.kebele_id,
            first_name: data.first_name,
            last_name: data.last_name ?? null,
            sex: data.sex,
            date_of_birth: data.date_of_birth,
            birth_facility_id: data.birth_facility_id ?? null,
            registration_source: data.registration_source ?? "mobile",
            photo_url: data.photo_url ?? null,
            created_by_profile_id: profileId,
          })
          .select(childrenSelect)
          .single();

        if (!error && newChild) {
          mappings.children[local_id] = (newChild as Record<string, unknown>).id as string;
        }
      }
    } catch {
      // skip failed item, continue with rest
    }
  }
}

// --- Vaccine Records sync ---

async function syncVaccineRecords(
  changes: SyncChange<VaccineRecordSyncPayload>[] | undefined,
  profileId: string,
  mappings: SyncMapping,
): Promise<void> {
  if (!changes || changes.length === 0) return;

  const recordsSelect =
    "id, child_id, vaccine_id, dose_number, administered_on, recorded_by_profile_id, facility_id, batch_number, notes, source, created_at, updated_at";

  for (const change of changes) {
    const { local_id, data } = change;

    try {
      const resolvedChildId = mappings.children[data.child_id] ?? data.child_id;
      if (!resolvedChildId) {
        mappings.vaccine_records[local_id] = local_id;
        continue;
      }

      const serverId: string | null = data.id && isServerId(data.id) ? data.id : null;

      const { data: existingByKey } = await supabase
        .from("child_vaccine_records")
        .select(recordsSelect)
        .eq("child_id", resolvedChildId)
        .eq("vaccine_id", data.vaccine_id)
        .eq("dose_number", data.dose_number)
        .maybeSingle();

      if (existingByKey) {
        if (clientWins(data.updated_at, existingByKey as Record<string, unknown>)) {
          const payload: Record<string, unknown> = {
            administered_on: data.administered_on,
            recorded_by_profile_id: profileId,
            facility_id: data.facility_id ?? null,
            batch_number: data.batch_number ?? null,
            notes: data.notes ?? null,
            source: data.source ?? "sync",
          };

          await supabase
            .from("child_vaccine_records")
            .update(payload)
            .eq("id", (existingByKey as Record<string, unknown>).id);
        }
        mappings.vaccine_records[local_id] = (existingByKey as Record<string, unknown>).id as string;
      } else {
        const { data: newRecord, error } = await supabase
          .from("child_vaccine_records")
          .insert({
            child_id: resolvedChildId,
            vaccine_id: data.vaccine_id,
            dose_number: data.dose_number,
            administered_on: data.administered_on,
            recorded_by_profile_id: profileId,
            facility_id: data.facility_id ?? null,
            batch_number: data.batch_number ?? null,
            notes: data.notes ?? null,
            source: data.source ?? "offline",
          })
          .select(recordsSelect)
          .single();

        if (!error && newRecord) {
          mappings.vaccine_records[local_id] = (newRecord as Record<string, unknown>).id as string;
        }
      }
    } catch {
      // skip failed item
    }
  }
}

// --- Follow-ups sync ---

async function syncFollowUps(
  changes: SyncChange<FollowUpSyncPayload>[] | undefined,
  profileId: string,
  mappings: SyncMapping,
): Promise<void> {
  if (!changes || changes.length === 0) return;

  const followUpsSelect =
    "id, child_id, hew_profile_id, scheduled_for, status, priority_rank, notes, created_by_profile_id, completed_at, created_at, updated_at";

  for (const change of changes) {
    const { local_id, data } = change;

    try {
      const resolvedChildId = mappings.children[data.child_id] ?? data.child_id;
      if (!resolvedChildId) {
        mappings.follow_ups[local_id] = local_id;
        continue;
      }

      const serverId: string | null = data.id && isServerId(data.id) ? data.id : null;

      if (serverId) {
        const existing = await findExisting(serverId, "child_follow_up_visits");
        if (existing) {
          if (clientWins(data.updated_at, existing)) {
            const payload: Record<string, unknown> = {};
            if (data.scheduled_for !== undefined) payload.scheduled_for = data.scheduled_for;
            if (data.status !== undefined) payload.status = data.status;
            if (data.priority_rank !== undefined) payload.priority_rank = data.priority_rank;
            if (data.notes !== undefined) payload.notes = data.notes;
            if (data.completed_at !== undefined) payload.completed_at = data.completed_at;

            if (Object.keys(payload).length > 0) {
              await supabase.from("child_follow_up_visits").update(payload).eq("id", serverId);
            }
          }
          mappings.follow_ups[local_id] = serverId;
        } else {
          const { data: newFollowUp, error } = await supabase
            .from("child_follow_up_visits")
            .insert({
              id: serverId,
              child_id: resolvedChildId,
              hew_profile_id: data.hew_profile_id ?? null,
              scheduled_for: data.scheduled_for,
              status: data.status ?? "planned",
              priority_rank: data.priority_rank ?? 0,
              notes: data.notes ?? null,
              created_by_profile_id: profileId,
              completed_at: data.completed_at ?? null,
            })
            .select(followUpsSelect)
            .single();

          if (!error && newFollowUp) {
            mappings.follow_ups[local_id] = (newFollowUp as Record<string, unknown>).id as string;
          }
        }
      } else {
        const { data: newFollowUp, error } = await supabase
          .from("child_follow_up_visits")
          .insert({
            child_id: resolvedChildId,
            hew_profile_id: data.hew_profile_id ?? null,
            scheduled_for: data.scheduled_for,
            status: data.status ?? "planned",
            priority_rank: data.priority_rank ?? 0,
            notes: data.notes ?? null,
            created_by_profile_id: profileId,
            completed_at: data.completed_at ?? null,
          })
          .select(followUpsSelect)
          .single();

        if (!error && newFollowUp) {
          mappings.follow_ups[local_id] = (newFollowUp as Record<string, unknown>).id as string;
        }
      }
    } catch {
      // skip failed item
    }
  }
}

// --- Home visits sync ---

async function syncHomeVisits(
  changes: SyncChange<HomeVisitSyncPayload>[] | undefined,
  profileId: string,
  mappings: SyncMapping,
): Promise<void> {
  if (!changes || changes.length === 0) return;

  const homeVisitsSelect =
    "id, hew_profile_id, child_id, household_id, scheduled_for, visit_purpose, status, notes, latitude, longitude, completed_at, created_at, updated_at";

  for (const change of changes) {
    const { local_id, data } = change;

    try {
      // child_id is optional for a home visit; resolve a local id when present.
      const resolvedChildId = data.child_id
        ? mappings.children[data.child_id] ?? data.child_id
        : null;

      const serverId: string | null = data.id && isServerId(data.id) ? data.id : null;

      if (serverId) {
        const existing = await findExisting(serverId, "home_visits");
        if (existing) {
          if (clientWins(data.updated_at, existing)) {
            const payload: Record<string, unknown> = {};
            if (data.scheduled_for !== undefined) payload.scheduled_for = data.scheduled_for;
            if (data.visit_purpose !== undefined) payload.visit_purpose = data.visit_purpose;
            if (data.status !== undefined) payload.status = data.status;
            if (data.notes !== undefined) payload.notes = data.notes;
            if (data.latitude !== undefined) payload.latitude = data.latitude;
            if (data.longitude !== undefined) payload.longitude = data.longitude;
            if (data.completed_at !== undefined) payload.completed_at = data.completed_at;

            if (Object.keys(payload).length > 0) {
              await supabase.from("home_visits").update(payload).eq("id", serverId);
            }
          }
          mappings.home_visits[local_id] = serverId;
        } else {
          const { data: newVisit, error } = await supabase
            .from("home_visits")
            .insert({
              id: serverId,
              hew_profile_id: data.hew_profile_id ?? profileId,
              child_id: resolvedChildId,
              household_id: data.household_id ?? null,
              scheduled_for: data.scheduled_for,
              visit_purpose: data.visit_purpose,
              status: data.status ?? "planned",
              notes: data.notes ?? null,
              latitude: data.latitude ?? null,
              longitude: data.longitude ?? null,
              completed_at: data.completed_at ?? null,
            })
            .select(homeVisitsSelect)
            .single();

          if (!error && newVisit) {
            mappings.home_visits[local_id] = (newVisit as Record<string, unknown>).id as string;
          }
        }
      } else {
        const { data: newVisit, error } = await supabase
          .from("home_visits")
          .insert({
            hew_profile_id: data.hew_profile_id ?? profileId,
            child_id: resolvedChildId,
            household_id: data.household_id ?? null,
            scheduled_for: data.scheduled_for,
            visit_purpose: data.visit_purpose,
            status: data.status ?? "planned",
            notes: data.notes ?? null,
            latitude: data.latitude ?? null,
            longitude: data.longitude ?? null,
            completed_at: data.completed_at ?? null,
          })
          .select(homeVisitsSelect)
          .single();

        if (!error && newVisit) {
          mappings.home_visits[local_id] = (newVisit as Record<string, unknown>).id as string;
        }
      }
    } catch {
      // skip failed item
    }
  }
}

// --- Pull server-side changes ---

async function getServerChanges(lastSyncedAt: string | null, serverTime: string) {
  const children: Record<string, unknown>[] = [];
  const vaccine_records: Record<string, unknown>[] = [];
  const follow_ups: Record<string, unknown>[] = [];
  const home_visits: Record<string, unknown>[] = [];

  const childrenSelect =
    "id, caregiver_profile_id, household_id, region_id, zone_id, woreda_id, kebele_id, first_name, last_name, sex, date_of_birth, birth_facility_id, registration_source, photo_url, is_active, created_by_profile_id, created_at, updated_at";
  const recordsSelect =
    "id, child_id, vaccine_id, dose_number, administered_on, recorded_by_profile_id, facility_id, batch_number, notes, source, created_at, updated_at";
  const followUpsSelect =
    "id, child_id, hew_profile_id, scheduled_for, status, priority_rank, notes, created_by_profile_id, completed_at, created_at, updated_at";
  const homeVisitsSelect =
    "id, hew_profile_id, child_id, household_id, scheduled_for, visit_purpose, status, notes, latitude, longitude, completed_at, created_at, updated_at";

  if (lastSyncedAt) {
    const { data: childData } = await supabase
      .from("children")
      .select(childrenSelect)
      .gt("updated_at", lastSyncedAt)
      .lte("updated_at", serverTime)
      .order("updated_at", { ascending: true });

    if (childData) children.push(...(childData as Record<string, unknown>[]));

    const { data: recordData } = await supabase
      .from("child_vaccine_records")
      .select(recordsSelect)
      .gt("updated_at", lastSyncedAt)
      .lte("updated_at", serverTime)
      .order("updated_at", { ascending: true });

    if (recordData) vaccine_records.push(...(recordData as Record<string, unknown>[]));

    const { data: followUpData } = await supabase
      .from("child_follow_up_visits")
      .select(followUpsSelect)
      .gt("updated_at", lastSyncedAt)
      .lte("updated_at", serverTime)
      .order("updated_at", { ascending: true });

    if (followUpData) follow_ups.push(...(followUpData as Record<string, unknown>[]));

    const { data: homeVisitData } = await supabase
      .from("home_visits")
      .select(homeVisitsSelect)
      .gt("updated_at", lastSyncedAt)
      .lte("updated_at", serverTime)
      .order("updated_at", { ascending: true });

    if (homeVisitData) home_visits.push(...(homeVisitData as Record<string, unknown>[]));
  }

  return { children, vaccine_records, follow_ups, home_visits };
}

// --- Main sync handler ---

export async function processSync(
  input: SyncRequest,
  profileId: string,
): Promise<SyncResponse> {
  const serverTime = new Date().toISOString();

  const mappings: SyncMapping = {
    children: {},
    vaccine_records: {},
    follow_ups: {},
    home_visits: {},
  };

  if (input.changes) {
    await syncChildren(input.changes.children, profileId, mappings);
    await syncVaccineRecords(input.changes.vaccine_records, profileId, mappings);
    await syncFollowUps(input.changes.follow_ups, profileId, mappings);
    await syncHomeVisits(input.changes.home_visits, profileId, mappings);
  }

  const serverChanges = await getServerChanges(input.last_synced_at, serverTime);

  return {
    mappings,
    changes: serverChanges,
    server_time: serverTime,
  };
}
