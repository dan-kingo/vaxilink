import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import type { HomeVisit, HomeVisitCreate, HomeVisitUpdate } from "../types/home-visits.types.js";

const supabase = getSupabaseClient();

const SELECT_FIELDS =
  "id, hew_profile_id, child_id, household_id, scheduled_for, visit_purpose, status, notes, latitude, longitude, completed_at, created_at, updated_at";

export async function createHomeVisit(input: HomeVisitCreate, hewProfileId: string): Promise<HomeVisit> {
  const { data, error } = await supabase
    .from("home_visits")
    .insert({
      hew_profile_id: hewProfileId,
      child_id: input.child_id ?? null,
      household_id: input.household_id ?? null,
      scheduled_for: input.scheduled_for,
      visit_purpose: input.visit_purpose,
      notes: input.notes ?? null,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
    })
    .select(SELECT_FIELDS)
    .single();

  if (error) throw new ApiError(error.message, 400);
  return data as HomeVisit;
}

export async function getHomeVisitById(id: string): Promise<HomeVisit> {
  const { data, error } = await supabase
    .from("home_visits")
    .select(SELECT_FIELDS)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new ApiError(error.message, 500);
  if (!data) throw new ApiError("Home visit not found", 404);
  return data as HomeVisit;
}

export async function listHomeVisits(params: {
  page: number;
  limit: number;
  hew_profile_id?: string | undefined;
  child_id?: string | undefined;
  status?: string | undefined;
  scheduled_from?: string | undefined;
  scheduled_to?: string | undefined;
}) {
  const page = Math.max(1, params.page);
  const limit = Math.min(100, Math.max(1, params.limit));
  const from = (page - 1) * limit;
  const to = page * limit - 1;

  let query = supabase
    .from("home_visits")
    .select(SELECT_FIELDS, { count: "exact" })
    .order("scheduled_for", { ascending: true });

  if (params.hew_profile_id) query = query.eq("hew_profile_id", params.hew_profile_id);
  if (params.child_id) query = query.eq("child_id", params.child_id);
  if (params.status) query = query.eq("status", params.status);
  if (params.scheduled_from) query = query.gte("scheduled_for", params.scheduled_from);
  if (params.scheduled_to) query = query.lte("scheduled_for", params.scheduled_to);

  const { data, count, error } = await query.range(from, to);

  if (error) throw new ApiError(error.message, 500);
  return {
    data: (data as HomeVisit[]) || [],
    total: count || 0,
    page,
    limit,
  };
}

export async function updateHomeVisit(id: string, updates: HomeVisitUpdate): Promise<HomeVisit> {
  const safeFields: (keyof HomeVisitUpdate)[] = [
    "scheduled_for", "visit_purpose", "status", "notes", "latitude", "longitude", "completed_at",
  ];

  const payload: Record<string, unknown> = {};
  for (const field of safeFields) {
    const val = updates[field];
    if (val !== undefined) {
      payload[field] = val;
    }
  }

  if (Object.keys(payload).length === 0) {
    throw new ApiError("No valid fields to update", 400);
  }

  const { data, error } = await supabase
    .from("home_visits")
    .update(payload)
    .eq("id", id)
    .select(SELECT_FIELDS)
    .single();

  if (error) throw new ApiError(error.message, 400);
  return data as HomeVisit;
}

export async function deleteHomeVisit(id: string): Promise<void> {
  const { error } = await supabase
    .from("home_visits")
    .delete()
    .eq("id", id);

  if (error) throw new ApiError(error.message, 400);
}

export async function completeHomeVisit(id: string, notes?: string | null | undefined): Promise<HomeVisit> {
  const payload: Record<string, unknown> = {
    status: "completed",
    completed_at: new Date().toISOString(),
  };
  // Only touch notes when the caller actually sent them — otherwise completing a
  // visit would wipe notes captured earlier in the field.
  if (notes !== undefined) payload.notes = notes;

  const { data, error } = await supabase
    .from("home_visits")
    .update(payload)
    .eq("id", id)
    .select(SELECT_FIELDS)
    .single();

  if (error) throw new ApiError(error.message, 400);
  return data as HomeVisit;
}
