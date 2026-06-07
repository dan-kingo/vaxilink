import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import type { Feedback, FeedbackCreate, FeedbackUpdate } from "../types/feedback.types.js";

const supabase = getSupabaseClient();

const SELECT_FIELDS =
  "id, submitted_by_profile_id, category, subject, message, status, resolution_notes, resolved_by_profile_id, resolved_at, created_at, updated_at";

export async function submitFeedback(input: FeedbackCreate, profileId: string): Promise<Feedback> {
  const { data, error } = await supabase
    .from("community_feedback")
    .insert({
      submitted_by_profile_id: profileId,
      category: input.category,
      subject: input.subject,
      message: input.message,
    })
    .select(SELECT_FIELDS)
    .single();

  if (error) throw new ApiError(error.message, 400);
  return data as Feedback;
}

export async function getFeedbackById(id: string): Promise<Feedback> {
  const { data, error } = await supabase
    .from("community_feedback")
    .select(SELECT_FIELDS)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new ApiError(error.message, 500);
  if (!data) throw new ApiError("Feedback not found", 404);
  return data as Feedback;
}

export async function listFeedback(params: {
  page: number;
  limit: number;
  status?: string | undefined;
  category?: string | undefined;
  submitted_by?: string | undefined;
}) {
  const page = Math.max(1, params.page);
  const limit = Math.min(100, Math.max(1, params.limit));
  const from = (page - 1) * limit;
  const to = page * limit - 1;

  let query = supabase
    .from("community_feedback")
    .select(SELECT_FIELDS, { count: "exact" })
    .order("created_at", { ascending: false });

  if (params.status) query = query.eq("status", params.status);
  if (params.category) query = query.eq("category", params.category);
  if (params.submitted_by) query = query.eq("submitted_by_profile_id", params.submitted_by);

  const { data, count, error } = await query.range(from, to);

  if (error) throw new ApiError(error.message, 500);
  return {
    data: (data as Feedback[]) || [],
    total: count || 0,
    page,
    limit,
  };
}

export async function resolveFeedback(
  id: string,
  updates: FeedbackUpdate,
  resolvedByProfileId: string,
): Promise<Feedback> {
  const payload: Record<string, unknown> = {};

  if (updates.status !== undefined) payload.status = updates.status;
  if (updates.resolution_notes !== undefined) payload.resolution_notes = updates.resolution_notes;

  if (updates.status === "resolved" || updates.status === "dismissed") {
    payload.resolved_by_profile_id = resolvedByProfileId;
    payload.resolved_at = new Date().toISOString();
  }

  if (Object.keys(payload).length === 0) {
    throw new ApiError("No valid fields to update", 400);
  }

  const { data, error } = await supabase
    .from("community_feedback")
    .update(payload)
    .eq("id", id)
    .select(SELECT_FIELDS)
    .single();

  if (error) throw new ApiError(error.message, 400);
  return data as Feedback;
}

export async function updateMyFeedback(
  id: string,
  profileId: string,
  updates: { category?: string; subject?: string; message?: string },
): Promise<Feedback> {
  const current = await getFeedbackById(id);

  if (current.submitted_by_profile_id !== profileId) {
    throw new ApiError("You can only edit your own feedback", 403);
  }

  if (current.status !== "open") {
    throw new ApiError("Only open feedback can be edited", 400);
  }

  const payload: Record<string, unknown> = {};
  if (updates.category !== undefined) payload.category = updates.category;
  if (updates.subject !== undefined) payload.subject = updates.subject;
  if (updates.message !== undefined) payload.message = updates.message;

  if (Object.keys(payload).length === 0) {
    throw new ApiError("No valid fields to update", 400);
  }

  const { data, error } = await supabase
    .from("community_feedback")
    .update(payload)
    .eq("id", id)
    .select(SELECT_FIELDS)
    .single();

  if (error) throw new ApiError(error.message, 400);
  return data as Feedback;
}

export async function deleteFeedback(id: string, profileId: string): Promise<void> {
  const current = await getFeedbackById(id);

  if (current.submitted_by_profile_id !== profileId) {
    throw new ApiError("You can only delete your own feedback", 403);
  }

  if (current.status !== "open") {
    throw new ApiError("Only open feedback can be deleted", 400);
  }

  const { error } = await supabase
    .from("community_feedback")
    .delete()
    .eq("id", id);

  if (error) throw new ApiError(error.message, 400);
}
