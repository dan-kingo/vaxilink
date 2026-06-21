import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import type {
  Feedback,
  FeedbackAttachment,
  FeedbackCreate,
  FeedbackDetail,
  FeedbackListItem,
  FeedbackMessage,
  FeedbackPriority,
  FeedbackStats,
  FeedbackStatus,
  FeedbackStatusHistory,
  FeedbackSubmitter,
  FeedbackUpdate,
} from "../types/feedback.types.js";

const supabase = getSupabaseClient();

const SELECT_FIELDS =
  "id, reference, submitted_by_profile_id, category, subject, message, status, priority, resolution_notes, resolved_by_profile_id, resolved_at, escalated_at, created_at, updated_at";

// Embedded submitter profile + administrative area names (all to-one FKs).
const SUBMITTER_SELECT = `
  submitter:submitted_by_profile_id (
    id, full_name, role, avatar_url,
    region:region_id (name),
    zone:zone_id (name),
    woreda:woreda_id (name),
    kebele:kebele_id (name)
  )
`;

type RawSubmitter = {
  id: string;
  full_name: string;
  role: string;
  avatar_url: string | null;
  region: { name: string } | null;
  zone: { name: string } | null;
  woreda: { name: string } | null;
  kebele: { name: string } | null;
} | null;

function mapSubmitter(raw: RawSubmitter, email: string | null): FeedbackSubmitter | null {
  if (!raw) return null;
  return {
    id: raw.id,
    full_name: raw.full_name,
    role: raw.role,
    avatar_url: raw.avatar_url,
    email,
    location: {
      kebele: raw.kebele?.name ?? null,
      woreda: raw.woreda?.name ?? null,
      region: raw.region?.name ?? null,
    },
  };
}

/** Resolves auth emails for a set of profile ids. Best-effort: failures map to null. */
async function getEmailsByIds(ids: string[]): Promise<Map<string, string | null>> {
  const unique = [...new Set(ids)];
  const entries = await Promise.all(
    unique.map(async (id) => {
      try {
        const { data } = await supabase.auth.admin.getUserById(id);
        return [id, data.user?.email ?? null] as const;
      } catch {
        return [id, null] as const;
      }
    }),
  );
  return new Map(entries);
}

// --- Mobile / shared CRUD ----------------------------------------------------

export async function submitFeedback(input: FeedbackCreate, profileId: string): Promise<Feedback> {
  const { data, error } = await supabase
    .from("community_feedback")
    .insert({
      submitted_by_profile_id: profileId,
      category: input.category,
      subject: input.subject,
      message: input.message,
      priority: input.priority ?? "medium",
      status: "new",
    })
    .select(SELECT_FIELDS)
    .single();

  if (error) throw new ApiError(error.message, 400);

  await supabase.from("feedback_status_history").insert({
    feedback_id: (data as Feedback).id,
    status: "new",
    note: "Feedback submitted.",
    changed_by_profile_id: profileId,
  });

  return data as Feedback;
}

export async function getFeedbackById(id: string): Promise<FeedbackDetail> {
  const { data, error } = await supabase
    .from("community_feedback")
    .select(`${SELECT_FIELDS}, ${SUBMITTER_SELECT}`)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new ApiError(error.message, 500);
  if (!data) throw new ApiError("Feedback not found", 404);

  const row = data as unknown as Feedback & { submitter: RawSubmitter };

  const [attachmentsRes, messagesRes, historyRes] = await Promise.all([
    supabase
      .from("feedback_attachments")
      .select("id, feedback_id, file_name, file_url, file_size, content_type, created_at")
      .eq("feedback_id", id)
      .order("created_at", { ascending: true }),
    supabase
      .from("feedback_messages")
      .select(
        "id, feedback_id, author_profile_id, type, body, created_at, author:author_profile_id (full_name, role, avatar_url)",
      )
      .eq("feedback_id", id)
      .order("created_at", { ascending: true }),
    supabase
      .from("feedback_status_history")
      .select(
        "id, feedback_id, status, note, changed_by_profile_id, created_at, changed_by:changed_by_profile_id (full_name, role)",
      )
      .eq("feedback_id", id)
      .order("created_at", { ascending: true }),
  ]);

  if (attachmentsRes.error) throw new ApiError(attachmentsRes.error.message, 500);
  if (messagesRes.error) throw new ApiError(messagesRes.error.message, 500);
  if (historyRes.error) throw new ApiError(historyRes.error.message, 500);

  const email = row.submitted_by_profile_id
    ? (await getEmailsByIds([row.submitted_by_profile_id])).get(row.submitted_by_profile_id) ?? null
    : null;

  const { submitter: rawSubmitter, ...feedback } = row;

  return {
    ...(feedback as Feedback),
    submitter: mapSubmitter(rawSubmitter, email),
    attachments: (attachmentsRes.data as FeedbackAttachment[]) ?? [],
    messages: (messagesRes.data as unknown as FeedbackMessage[]) ?? [],
    history: (historyRes.data as unknown as FeedbackStatusHistory[]) ?? [],
  };
}

export async function listFeedback(params: {
  page: number;
  limit: number;
  status?: FeedbackStatus | undefined;
  category?: string | undefined;
  priority?: FeedbackPriority | undefined;
  q?: string | undefined;
  submitted_by?: string | undefined;
  start_date?: string | undefined;
  end_date?: string | undefined;
}) {
  const page = Math.max(1, params.page);
  const limit = Math.min(100, Math.max(1, params.limit));
  const from = (page - 1) * limit;
  const to = page * limit - 1;

  let query = supabase
    .from("community_feedback")
    .select(`${SELECT_FIELDS}, ${SUBMITTER_SELECT}`, { count: "exact" })
    .order("created_at", { ascending: false });

  if (params.status) query = query.eq("status", params.status);
  if (params.category) query = query.eq("category", params.category);
  if (params.priority) query = query.eq("priority", params.priority);
  if (params.submitted_by) query = query.eq("submitted_by_profile_id", params.submitted_by);
  if (params.start_date) query = query.gte("created_at", params.start_date);
  if (params.end_date) query = query.lte("created_at", params.end_date);
  if (params.q) {
    const term = params.q.replace(/[%,]/g, "");
    query = query.or(`subject.ilike.%${term}%,message.ilike.%${term}%`);
  }

  const { data, count, error } = await query.range(from, to);
  if (error) throw new ApiError(error.message, 500);

  const rows = (data as unknown as (Feedback & { submitter: RawSubmitter })[]) ?? [];
  const submitterIds = rows
    .map((r) => r.submitted_by_profile_id)
    .filter((v): v is string => Boolean(v));
  const emails = await getEmailsByIds(submitterIds);

  const items: FeedbackListItem[] = rows.map((row) => {
    const { submitter, ...feedback } = row;
    return {
      ...(feedback as Feedback),
      submitter: mapSubmitter(
        submitter,
        row.submitted_by_profile_id ? emails.get(row.submitted_by_profile_id) ?? null : null,
      ),
    };
  });

  return { data: items, total: count ?? 0, page, limit };
}

// --- Stats -------------------------------------------------------------------

export async function getFeedbackStats(range: {
  start_date?: string | undefined;
  end_date?: string | undefined;
}): Promise<FeedbackStats> {
  const countWith = async (
    start: string | undefined,
    end: string | undefined,
    apply: (q: ReturnType<typeof buildBase>) => ReturnType<typeof buildBase> = (q) => q,
  ): Promise<number> => {
    let q = buildBase();
    if (start) q = q.gte("created_at", start);
    if (end) q = q.lte("created_at", end);
    q = apply(q);
    const { count, error } = await q;
    if (error) throw new ApiError(error.message, 500);
    return count ?? 0;
  };

  function buildBase() {
    return supabase
      .from("community_feedback")
      .select("*", { count: "exact", head: true });
  }

  const { start_date, end_date } = range;

  // Newly submitted feedback is created with status "new"; admins treat both
  // "new" and "pending" as the single open/pending bucket. Counting only
  // "pending" hid every fresh submission from the dashboard stat.
  const OPEN_STATUSES = ["new", "pending"];

  const [total, resolved, pending, highPriority] = await Promise.all([
    countWith(start_date, end_date),
    countWith(start_date, end_date, (q) => q.eq("status", "resolved")),
    countWith(start_date, end_date, (q) => q.in("status", OPEN_STATUSES)),
    countWith(start_date, end_date, (q) => q.eq("priority", "high")),
  ]);

  let trends: FeedbackStats["trends"] = null;

  if (start_date && end_date) {
    const startMs = new Date(start_date).getTime();
    const endMs = new Date(end_date).getTime();
    if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs > startMs) {
      const prevEnd = new Date(startMs - 1).toISOString();
      const prevStart = new Date(startMs - (endMs - startMs)).toISOString();

      const [pTotal, pResolved, pPending, pHigh] = await Promise.all([
        countWith(prevStart, prevEnd),
        countWith(prevStart, prevEnd, (q) => q.eq("status", "resolved")),
        countWith(prevStart, prevEnd, (q) => q.in("status", OPEN_STATUSES)),
        countWith(prevStart, prevEnd, (q) => q.eq("priority", "high")),
      ]);

      const pct = (cur: number, prev: number) =>
        prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null;

      trends = {
        total: pct(total, pTotal),
        resolved: pct(resolved, pResolved),
        pending: pct(pending, pPending),
        high_priority: pct(highPriority, pHigh),
      };
    }
  }

  return { total, resolved, pending, high_priority: highPriority, trends };
}

// --- Admin workflow ----------------------------------------------------------

export async function changeFeedbackStatus(
  id: string,
  status: FeedbackStatus,
  note: string | undefined,
  adminId: string,
): Promise<FeedbackDetail> {
  const payload: Record<string, unknown> = { status };
  if (status === "resolved") {
    payload.resolved_by_profile_id = adminId;
    payload.resolved_at = new Date().toISOString();
  } else {
    payload.resolved_at = null;
    payload.resolved_by_profile_id = null;
  }

  const { error } = await supabase
    .from("community_feedback")
    .update(payload)
    .eq("id", id);
  if (error) throw new ApiError(error.message, 400);

  await supabase.from("feedback_status_history").insert({
    feedback_id: id,
    status,
    note: note ?? null,
    changed_by_profile_id: adminId,
  });

  return getFeedbackById(id);
}

export async function updateResolutionNotes(
  id: string,
  notes: string | null,
): Promise<FeedbackDetail> {
  const { error } = await supabase
    .from("community_feedback")
    .update({ resolution_notes: notes })
    .eq("id", id);
  if (error) throw new ApiError(error.message, 400);
  return getFeedbackById(id);
}

export async function escalateFeedback(
  id: string,
  note: string | undefined,
  adminId: string,
): Promise<FeedbackDetail> {
  const current = await getFeedbackById(id);
  const nextStatus: FeedbackStatus =
    current.status === "resolved" ? current.status : "in_progress";

  const { error } = await supabase
    .from("community_feedback")
    .update({ escalated_at: new Date().toISOString(), status: nextStatus })
    .eq("id", id);
  if (error) throw new ApiError(error.message, 400);

  await supabase.from("feedback_messages").insert({
    feedback_id: id,
    author_profile_id: null,
    type: "system",
    body: note ? `Escalated to Woreda: ${note}` : "Escalated to Woreda health office.",
  });
  await supabase.from("feedback_status_history").insert({
    feedback_id: id,
    status: nextStatus,
    note: note ?? "Escalated to Woreda health office.",
    changed_by_profile_id: adminId,
  });

  return getFeedbackById(id);
}

export async function addFeedbackMessage(
  id: string,
  body: string,
  authorId: string,
): Promise<FeedbackMessage> {
  const { data, error } = await supabase
    .from("feedback_messages")
    .insert({ feedback_id: id, author_profile_id: authorId, type: "reply", body })
    .select(
      "id, feedback_id, author_profile_id, type, body, created_at, author:author_profile_id (full_name, role, avatar_url)",
    )
    .single();
  if (error) throw new ApiError(error.message, 400);
  return data as unknown as FeedbackMessage;
}

export async function addFeedbackAttachment(
  id: string,
  attachment: {
    file_name: string;
    file_url: string;
    file_size: number;
    content_type: string | null;
  },
  uploaderId: string,
): Promise<FeedbackAttachment> {
  const { data, error } = await supabase
    .from("feedback_attachments")
    .insert({
      feedback_id: id,
      file_name: attachment.file_name,
      file_url: attachment.file_url,
      file_size: attachment.file_size,
      content_type: attachment.content_type,
      uploaded_by_profile_id: uploaderId,
    })
    .select("id, feedback_id, file_name, file_url, file_size, content_type, created_at")
    .single();
  if (error) throw new ApiError(error.message, 400);
  return data as FeedbackAttachment;
}

/** Back-compat resolve endpoint: applies status/notes and records history. */
export async function resolveFeedback(
  id: string,
  updates: FeedbackUpdate,
  resolvedByProfileId: string,
): Promise<FeedbackDetail> {
  if (updates.resolution_notes !== undefined) {
    await supabase
      .from("community_feedback")
      .update({ resolution_notes: updates.resolution_notes })
      .eq("id", id);
  }
  if (updates.status !== undefined) {
    return changeFeedbackStatus(id, updates.status, undefined, resolvedByProfileId);
  }
  return getFeedbackById(id);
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
  if (current.status !== "new") {
    throw new ApiError("Only new feedback can be edited", 400);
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

export async function deleteFeedback(
  id: string,
  profileId: string,
  isAdmin = false,
): Promise<void> {
  // Admins moderate any feedback; submitters may only delete their own "new" item.
  if (!isAdmin) {
    const current = await getFeedbackById(id);
    if (current.submitted_by_profile_id !== profileId) {
      throw new ApiError("You can only delete your own feedback", 403);
    }
    if (current.status !== "new") {
      throw new ApiError("Only new feedback can be deleted", 400);
    }
  }

  const { error } = await supabase.from("community_feedback").delete().eq("id", id);
  if (error) throw new ApiError(error.message, 400);
}
