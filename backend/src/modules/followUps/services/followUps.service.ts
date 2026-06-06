import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import type { FollowUp, FollowUpCreate, FollowUpUpdate } from "../types/followUps.types.js";

const supabase = getSupabaseClient();

const SELECT_FIELDS =
  "id, child_id, hew_profile_id, scheduled_for, status, priority_rank, notes, created_by_profile_id, completed_at, created_at, updated_at";

export async function createFollowUp(input: FollowUpCreate, createdByProfileId: string | undefined): Promise<FollowUp> {
  const { data, error } = await supabase
    .from("child_follow_up_visits")
    .insert({
      child_id: input.child_id,
      hew_profile_id: input.hew_profile_id ?? null,
      scheduled_for: input.scheduled_for,
      priority_rank: input.priority_rank ?? 0,
      notes: input.notes ?? null,
      created_by_profile_id: createdByProfileId ?? null,
    })
    .select(SELECT_FIELDS)
    .single();

  if (error) throw new ApiError(error.message, 400);
  return data as FollowUp;
}

export async function getFollowUpById(id: string): Promise<FollowUp> {
  const { data, error } = await supabase
    .from("child_follow_up_visits")
    .select(SELECT_FIELDS)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new ApiError(error.message, 500);
  if (!data) throw new ApiError("Follow-up visit not found", 404);
  return data as FollowUp;
}

export async function listFollowUps(params: {
  page: number;
  limit: number;
  child_id?: string | undefined;
  hew_profile_id?: string | undefined;
  status?: string | undefined;
}) {
  const page = Math.max(1, params.page);
  const limit = Math.min(100, Math.max(1, params.limit));
  const from = (page - 1) * limit;
  const to = page * limit - 1;

  let query = supabase
    .from("child_follow_up_visits")
    .select(SELECT_FIELDS, { count: "exact" })
    .order("scheduled_for", { ascending: false });

  if (params.child_id) query = query.eq("child_id", params.child_id);
  if (params.hew_profile_id) query = query.eq("hew_profile_id", params.hew_profile_id);
  if (params.status) query = query.eq("status", params.status);

  const { data, count, error } = await query.range(from, to);

  if (error) throw new ApiError(error.message, 500);
  return {
    data: (data as FollowUp[]) || [],
    total: count || 0,
    page,
    limit,
  };
}

export async function updateFollowUp(id: string, updates: FollowUpUpdate): Promise<FollowUp> {
  const safeFields: (keyof FollowUpUpdate)[] = [
    "scheduled_for",
    "status",
    "priority_rank",
    "notes",
    "completed_at",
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
    .from("child_follow_up_visits")
    .update(payload)
    .eq("id", id)
    .select(SELECT_FIELDS)
    .single();

  if (error) throw new ApiError(error.message, 400);
  return data as FollowUp;
}

export async function deleteFollowUp(id: string): Promise<void> {
  const { error } = await supabase
    .from("child_follow_up_visits")
    .delete()
    .eq("id", id);

  if (error) throw new ApiError(error.message, 400);
}
