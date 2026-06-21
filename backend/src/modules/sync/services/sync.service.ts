import { getSupabaseClient } from "../../../database/index.js";
import {
  getCaregiverChildIds,
  getChildIdsInHewKebeles,
} from "../../../shared/utils/access.js";
import { clearAnalyticsCache } from "../../analytics/services/analytics.service.js";
import type { AuthProfile } from "../../auth/types/auth.types.js";
import type {
  SyncRequest,
  SyncResponse,
  SyncMapping,
  SyncResults,
  SyncItemResult,
  SyncChange,
  ChildSyncPayload,
  VaccineRecordSyncPayload,
  FollowUpSyncPayload,
  HomeVisitSyncPayload,
} from "../types/sync.types.js";

const supabase = getSupabaseClient();

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isServerId(id: string | undefined | null): id is string {
  return !!id && UUID_REGEX.test(id);
}

// --- Per-item result builders ---

function applied(local_id: string, server_id: string): SyncItemResult {
  return { local_id, status: "applied", server_id };
}
function conflict(local_id: string, server_id: string, reason: string): SyncItemResult {
  return { local_id, status: "conflict", server_id, reason };
}
function rejected(local_id: string, reason: string): SyncItemResult {
  return { local_id, status: "rejected", reason };
}

async function findExisting(serverId: string, table: string): Promise<Record<string, unknown> | null> {
  const { data } = await supabase
    .from(table)
    .select("*")
    .eq("id", serverId)
    .maybeSingle();
  return data;
}

/**
 * Last-write-wins verdict for an update against an existing server row.
 * Requires the client to send `updated_at`: without it we cannot order the two
 * versions, so we refuse to overwrite and report a conflict (the prior code
 * silently let the client win, which could clobber a newer server edit).
 */
function lwwVerdict(
  clientUpdatedAt: string | undefined,
  serverRecord: Record<string, unknown>,
): "apply" | "conflict" {
  if (!clientUpdatedAt) return "conflict";
  const serverUpdatedAt = serverRecord.updated_at as string | undefined;
  if (!serverUpdatedAt) return "apply";
  return new Date(clientUpdatedAt).getTime() > new Date(serverUpdatedAt).getTime()
    ? "apply"
    : "conflict";
}

// --- Children sync ---

async function syncChildren(
  changes: SyncChange<ChildSyncPayload>[] | undefined,
  profileId: string,
  mappings: SyncMapping,
): Promise<SyncItemResult[]> {
  const results: SyncItemResult[] = [];
  if (!changes || changes.length === 0) return results;

  const childrenSelect =
    "id, caregiver_profile_id, household_id, region_id, zone_id, woreda_id, kebele_id, first_name, last_name, sex, date_of_birth, birth_facility_id, registration_source, photo_url, is_active, created_by_profile_id, created_at, updated_at";

  for (const change of changes) {
    const { local_id, data } = change;

    try {
      const serverId = isServerId(data.id) ? data.id : null;

      // Soft-delete: flag the row inactive. A never-synced row is a no-op.
      if (change.action === "delete") {
        if (serverId) {
          await supabase.from("children").update({ is_active: false }).eq("id", serverId);
          mappings.children[local_id] = serverId;
          results.push(applied(local_id, serverId));
        } else {
          results.push(applied(local_id, local_id));
        }
        continue;
      }

      if (serverId) {
        const existing = await findExisting(serverId, "children");
        if (existing) {
          const verdict = lwwVerdict(data.updated_at, existing);
          if (verdict === "apply") {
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
            mappings.children[local_id] = serverId;
            results.push(applied(local_id, serverId));
          } else {
            mappings.children[local_id] = serverId;
            results.push(conflict(local_id, serverId, "Server has a newer version"));
          }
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
          if (error) {
            results.push(rejected(local_id, error.message));
          } else {
            mappings.children[local_id] = serverId;
            results.push(applied(local_id, serverId));
          }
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

        if (error || !newChild) {
          results.push(rejected(local_id, error?.message ?? "Insert failed"));
        } else {
          const newId = (newChild as Record<string, unknown>).id as string;
          mappings.children[local_id] = newId;
          results.push(applied(local_id, newId));
        }
      }
    } catch (err) {
      results.push(rejected(local_id, (err as Error).message));
    }
  }

  return results;
}

// --- Vaccine Records sync ---

async function syncVaccineRecords(
  changes: SyncChange<VaccineRecordSyncPayload>[] | undefined,
  profileId: string,
  mappings: SyncMapping,
): Promise<SyncItemResult[]> {
  const results: SyncItemResult[] = [];
  if (!changes || changes.length === 0) return results;

  const recordsSelect =
    "id, child_id, vaccine_id, dose_number, administered_on, recorded_by_profile_id, facility_id, batch_number, notes, source, created_at, updated_at";

  for (const change of changes) {
    const { local_id, data } = change;

    try {
      const resolvedChildId = mappings.children[data.child_id] ?? data.child_id;
      if (!resolvedChildId) {
        results.push(rejected(local_id, "Unresolved child reference"));
        continue;
      }

      // Delete: a vaccine record is factual, so removing a wrongly-entered dose
      // is a hard delete keyed by the unique (child, vaccine, dose) tuple.
      if (change.action === "delete") {
        const { data: existing } = await supabase
          .from("child_vaccine_records")
          .select("id")
          .eq("child_id", resolvedChildId)
          .eq("vaccine_id", data.vaccine_id)
          .eq("dose_number", data.dose_number)
          .maybeSingle();
        if (existing) {
          const existingId = (existing as Record<string, unknown>).id as string;
          await supabase.from("child_vaccine_records").delete().eq("id", existingId);
          results.push(applied(local_id, existingId));
        } else {
          results.push(applied(local_id, local_id));
        }
        continue;
      }

      const { data: existingByKey } = await supabase
        .from("child_vaccine_records")
        .select(recordsSelect)
        .eq("child_id", resolvedChildId)
        .eq("vaccine_id", data.vaccine_id)
        .eq("dose_number", data.dose_number)
        .maybeSingle();

      if (existingByKey) {
        const existingId = (existingByKey as Record<string, unknown>).id as string;
        const verdict = lwwVerdict(data.updated_at, existingByKey as Record<string, unknown>);
        if (verdict === "apply") {
          const payload: Record<string, unknown> = {
            administered_on: data.administered_on,
            recorded_by_profile_id: profileId,
            facility_id: data.facility_id ?? null,
            batch_number: data.batch_number ?? null,
            notes: data.notes ?? null,
            source: data.source ?? "sync",
          };

          await supabase.from("child_vaccine_records").update(payload).eq("id", existingId);
          mappings.vaccine_records[local_id] = existingId;
          results.push(applied(local_id, existingId));
        } else {
          mappings.vaccine_records[local_id] = existingId;
          results.push(conflict(local_id, existingId, "Server has a newer version"));
        }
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

        if (error || !newRecord) {
          results.push(rejected(local_id, error?.message ?? "Insert failed"));
        } else {
          const newId = (newRecord as Record<string, unknown>).id as string;
          mappings.vaccine_records[local_id] = newId;
          results.push(applied(local_id, newId));
        }
      }
    } catch (err) {
      results.push(rejected(local_id, (err as Error).message));
    }
  }

  return results;
}

// --- Follow-ups sync ---

async function syncFollowUps(
  changes: SyncChange<FollowUpSyncPayload>[] | undefined,
  profileId: string,
  mappings: SyncMapping,
): Promise<SyncItemResult[]> {
  const results: SyncItemResult[] = [];
  if (!changes || changes.length === 0) return results;

  const followUpsSelect =
    "id, child_id, hew_profile_id, scheduled_for, status, priority_rank, notes, created_by_profile_id, completed_at, created_at, updated_at";

  for (const change of changes) {
    const { local_id, data } = change;

    try {
      const resolvedChildId = mappings.children[data.child_id] ?? data.child_id;
      if (!resolvedChildId) {
        results.push(rejected(local_id, "Unresolved child reference"));
        continue;
      }

      const serverId = isServerId(data.id) ? data.id : null;

      // Delete: cancel the visit rather than hard-removing the history.
      if (change.action === "delete") {
        if (serverId) {
          await supabase
            .from("child_follow_up_visits")
            .update({ status: "cancelled" })
            .eq("id", serverId);
          mappings.follow_ups[local_id] = serverId;
          results.push(applied(local_id, serverId));
        } else {
          results.push(applied(local_id, local_id));
        }
        continue;
      }

      if (serverId) {
        const existing = await findExisting(serverId, "child_follow_up_visits");
        if (existing) {
          const verdict = lwwVerdict(data.updated_at, existing);
          if (verdict === "apply") {
            const payload: Record<string, unknown> = {};
            if (data.scheduled_for !== undefined) payload.scheduled_for = data.scheduled_for;
            if (data.status !== undefined) payload.status = data.status;
            if (data.priority_rank !== undefined) payload.priority_rank = data.priority_rank;
            if (data.notes !== undefined) payload.notes = data.notes;
            if (data.completed_at !== undefined) payload.completed_at = data.completed_at;

            if (Object.keys(payload).length > 0) {
              await supabase.from("child_follow_up_visits").update(payload).eq("id", serverId);
            }
            mappings.follow_ups[local_id] = serverId;
            results.push(applied(local_id, serverId));
          } else {
            mappings.follow_ups[local_id] = serverId;
            results.push(conflict(local_id, serverId, "Server has a newer version"));
          }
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

          if (error || !newFollowUp) {
            results.push(rejected(local_id, error?.message ?? "Insert failed"));
          } else {
            mappings.follow_ups[local_id] = serverId;
            results.push(applied(local_id, serverId));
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

        if (error || !newFollowUp) {
          results.push(rejected(local_id, error?.message ?? "Insert failed"));
        } else {
          const newId = (newFollowUp as Record<string, unknown>).id as string;
          mappings.follow_ups[local_id] = newId;
          results.push(applied(local_id, newId));
        }
      }
    } catch (err) {
      results.push(rejected(local_id, (err as Error).message));
    }
  }

  return results;
}

// --- Home visits sync ---

async function syncHomeVisits(
  changes: SyncChange<HomeVisitSyncPayload>[] | undefined,
  profileId: string,
  mappings: SyncMapping,
): Promise<SyncItemResult[]> {
  const results: SyncItemResult[] = [];
  if (!changes || changes.length === 0) return results;

  const homeVisitsSelect =
    "id, hew_profile_id, child_id, household_id, scheduled_for, visit_purpose, status, notes, latitude, longitude, completed_at, created_at, updated_at";

  for (const change of changes) {
    const { local_id, data } = change;

    try {
      // child_id is optional for a home visit; resolve a local id when present.
      const resolvedChildId = data.child_id
        ? mappings.children[data.child_id] ?? data.child_id
        : null;

      const serverId = isServerId(data.id) ? data.id : null;

      // Delete: cancel the visit rather than hard-removing the history.
      if (change.action === "delete") {
        if (serverId) {
          await supabase.from("home_visits").update({ status: "cancelled" }).eq("id", serverId);
          mappings.home_visits[local_id] = serverId;
          results.push(applied(local_id, serverId));
        } else {
          results.push(applied(local_id, local_id));
        }
        continue;
      }

      if (serverId) {
        const existing = await findExisting(serverId, "home_visits");
        if (existing) {
          const verdict = lwwVerdict(data.updated_at, existing);
          if (verdict === "apply") {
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
            mappings.home_visits[local_id] = serverId;
            results.push(applied(local_id, serverId));
          } else {
            mappings.home_visits[local_id] = serverId;
            results.push(conflict(local_id, serverId, "Server has a newer version"));
          }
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

          if (error || !newVisit) {
            results.push(rejected(local_id, error?.message ?? "Insert failed"));
          } else {
            mappings.home_visits[local_id] = serverId;
            results.push(applied(local_id, serverId));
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

        if (error || !newVisit) {
          results.push(rejected(local_id, error?.message ?? "Insert failed"));
        } else {
          const newId = (newVisit as Record<string, unknown>).id as string;
          mappings.home_visits[local_id] = newId;
          results.push(applied(local_id, newId));
        }
      }
    } catch (err) {
      results.push(rejected(local_id, (err as Error).message));
    }
  }

  return results;
}

// --- Pull server-side changes (scoped to the caller) ---

/**
 * The set of children a device is allowed to pull. `"all"` means no restriction
 * (admin); an array (possibly empty) lists the only child ids in scope.
 */
type AllowedChildren = "all" | string[];

async function resolveAllowedChildren(user: AuthProfile): Promise<AllowedChildren> {
  if (user.role === "admin") return "all";
  if (user.role === "caregiver") return getCaregiverChildIds(user.id);
  if (user.role === "hew") return getChildIdsInHewKebeles(user.id);
  return [];
}

async function getServerChanges(
  lastSyncedAt: string | null,
  serverTime: string,
  user: AuthProfile,
  allowed: AllowedChildren,
) {
  const children: Record<string, unknown>[] = [];
  const vaccine_records: Record<string, unknown>[] = [];
  const follow_ups: Record<string, unknown>[] = [];
  const home_visits: Record<string, unknown>[] = [];

  // Nothing to pull on a first sync, or when a non-admin has no children in
  // scope (an empty allow-list must never fall through to an unfiltered query).
  if (!lastSyncedAt) return { children, vaccine_records, follow_ups, home_visits };
  const scoped = allowed !== "all";
  if (scoped && allowed.length === 0) {
    return { children, vaccine_records, follow_ups, home_visits };
  }
  const childIds = scoped ? (allowed as string[]) : [];

  const childrenSelect =
    "id, caregiver_profile_id, household_id, region_id, zone_id, woreda_id, kebele_id, first_name, last_name, sex, date_of_birth, birth_facility_id, registration_source, photo_url, is_active, created_by_profile_id, created_at, updated_at";
  const recordsSelect =
    "id, child_id, vaccine_id, dose_number, administered_on, recorded_by_profile_id, facility_id, batch_number, notes, source, created_at, updated_at";
  const followUpsSelect =
    "id, child_id, hew_profile_id, scheduled_for, status, priority_rank, notes, created_by_profile_id, completed_at, created_at, updated_at";
  const homeVisitsSelect =
    "id, hew_profile_id, child_id, household_id, scheduled_for, visit_purpose, status, notes, latitude, longitude, completed_at, created_at, updated_at";

  let childQuery = supabase
    .from("children")
    .select(childrenSelect)
    .gt("updated_at", lastSyncedAt)
    .lte("updated_at", serverTime)
    .order("updated_at", { ascending: true });
  if (scoped) childQuery = childQuery.in("id", childIds);
  const { data: childData } = await childQuery;
  if (childData) children.push(...(childData as Record<string, unknown>[]));

  let recordQuery = supabase
    .from("child_vaccine_records")
    .select(recordsSelect)
    .gt("updated_at", lastSyncedAt)
    .lte("updated_at", serverTime)
    .order("updated_at", { ascending: true });
  if (scoped) recordQuery = recordQuery.in("child_id", childIds);
  const { data: recordData } = await recordQuery;
  if (recordData) vaccine_records.push(...(recordData as Record<string, unknown>[]));

  let followUpQuery = supabase
    .from("child_follow_up_visits")
    .select(followUpsSelect)
    .gt("updated_at", lastSyncedAt)
    .lte("updated_at", serverTime)
    .order("updated_at", { ascending: true });
  if (scoped) followUpQuery = followUpQuery.in("child_id", childIds);
  const { data: followUpData } = await followUpQuery;
  if (followUpData) follow_ups.push(...(followUpData as Record<string, unknown>[]));

  let homeVisitQuery = supabase
    .from("home_visits")
    .select(homeVisitsSelect)
    .gt("updated_at", lastSyncedAt)
    .lte("updated_at", serverTime)
    .order("updated_at", { ascending: true });
  if (scoped) {
    // A HEW also owns visits they logged anywhere; caregivers only see visits
    // tied to their own children.
    if (user.role === "hew") {
      homeVisitQuery = homeVisitQuery.or(
        `hew_profile_id.eq.${user.id},child_id.in.(${childIds.join(",")})`,
      );
    } else {
      homeVisitQuery = homeVisitQuery.in("child_id", childIds);
    }
  }
  const { data: homeVisitData } = await homeVisitQuery;
  if (homeVisitData) home_visits.push(...(homeVisitData as Record<string, unknown>[]));

  return { children, vaccine_records, follow_ups, home_visits };
}

// --- Main sync handler ---

export async function processSync(
  input: SyncRequest,
  user: AuthProfile,
): Promise<SyncResponse> {
  const serverTime = new Date().toISOString();
  const profileId = user.id;

  const mappings: SyncMapping = {
    children: {},
    vaccine_records: {},
    follow_ups: {},
    home_visits: {},
  };

  const results: SyncResults = {
    children: [],
    vaccine_records: [],
    follow_ups: [],
    home_visits: [],
  };

  if (input.changes) {
    // Children first so dependent records can resolve their parent's server id.
    results.children = await syncChildren(input.changes.children, profileId, mappings);
    results.vaccine_records = await syncVaccineRecords(input.changes.vaccine_records, profileId, mappings);
    results.follow_ups = await syncFollowUps(input.changes.follow_ups, profileId, mappings);
    results.home_visits = await syncHomeVisits(input.changes.home_visits, profileId, mappings);

    // A batch may have created children / recorded doses — drop stale analytics.
    const wrote =
      results.children.length > 0 ||
      results.vaccine_records.length > 0 ||
      results.follow_ups.length > 0 ||
      results.home_visits.length > 0;
    if (wrote) clearAnalyticsCache();
  }

  const allowed = await resolveAllowedChildren(user);
  const serverChanges = await getServerChanges(input.last_synced_at, serverTime, user, allowed);

  return {
    mappings,
    results,
    changes: serverChanges,
    server_time: serverTime,
  };
}
