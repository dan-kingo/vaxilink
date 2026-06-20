import { getSupabaseClient } from "../../database/index.js";
import ApiError from "../../errors/ApiError.js";

type NotificationCategory = "coverage" | "zero_dose" | "feedback" | "system";
type NotificationPriority = "high" | "medium" | "low";

type InAppPayload = {
  title: string;
  body: string;
  category?: NotificationCategory;
  priority?: NotificationPriority;
  data?: Record<string, unknown>;
};

const SELECT_FIELDS =
  "id, profile_id, category, priority, title, body, data, is_read, is_resolved, read_at, resolved_at, created_at";

export async function sendInAppNotification(
  profileId: string,
  payload: InAppPayload,
): Promise<void> {
  const supabase = getSupabaseClient();

  const { error } = await supabase.from("notifications").insert({
    profile_id: profileId,
    title: payload.title,
    body: payload.body,
    category: payload.category ?? "system",
    priority: payload.priority ?? "medium",
    data: payload.data ?? {},
  });

  if (error) throw error;
}

export async function sendInAppBulk(
  profileIds: string[],
  payload: InAppPayload,
): Promise<void> {
  const supabase = getSupabaseClient();

  const rows = profileIds.map((profileId) => ({
    profile_id: profileId,
    title: payload.title,
    body: payload.body,
    category: payload.category ?? "system",
    priority: payload.priority ?? "medium",
    data: payload.data ?? {},
  }));

  const { error } = await supabase.from("notifications").insert(rows);

  if (error) throw error;
}

export type ListNotificationsParams = {
  page: number;
  limit: number;
  category?: string | undefined;
  priority?: string | undefined;
  read?: "all" | "read" | "unread";
  resolved?: "all" | "resolved" | "unresolved";
  sort?: "newest" | "oldest" | "priority";
  start_date?: string | undefined;
  end_date?: string | undefined;
};

export async function getNotifications(
  profileId: string,
  params: ListNotificationsParams,
) {
  const supabase = getSupabaseClient();

  const page = Math.max(1, params.page);
  const limit = Math.min(100, Math.max(1, params.limit));
  const from = (page - 1) * limit;
  const to = page * limit - 1;

  let query = supabase
    .from("notifications")
    .select(SELECT_FIELDS, { count: "exact" })
    .eq("profile_id", profileId);

  if (params.start_date) query = query.gte("created_at", params.start_date);
  if (params.end_date) query = query.lte("created_at", params.end_date);
  if (params.category) query = query.eq("category", params.category);
  if (params.priority) query = query.eq("priority", params.priority);
  if (params.read === "read") query = query.eq("is_read", true);
  if (params.read === "unread") query = query.eq("is_read", false);
  if (params.resolved === "resolved") query = query.eq("is_resolved", true);
  if (params.resolved === "unresolved") query = query.eq("is_resolved", false);

  if (params.sort === "oldest") {
    query = query.order("created_at", { ascending: true });
  } else if (params.sort === "priority") {
    query = query
      .order("priority_rank", { ascending: false })
      .order("created_at", { ascending: false });
  } else {
    query = query.order("created_at", { ascending: false });
  }

  const { data, count, error } = await query.range(from, to);

  if (error) throw new ApiError(error.message, 500);

  return {
    data: data ?? [],
    total: count ?? 0,
    page,
    limit,
  };
}

type StatsRange = { start_date?: string | undefined; end_date?: string | undefined };

/**
 * Headline counts and per-category counts behind the Notifications Center stat
 * cards and category sidebar. All counts respect the supplied date range so the
 * UI stays consistent with the active day filter.
 */
export async function getNotificationStats(profileId: string, range: StatsRange) {
  const supabase = getSupabaseClient();

  const countWith = async (
    apply: (q: any) => any = (q) => q,
  ): Promise<number> => {
    let q = supabase
      .from("notifications")
      .select("*", { count: "exact", head: true })
      .eq("profile_id", profileId);
    if (range.start_date) q = q.gte("created_at", range.start_date);
    if (range.end_date) q = q.lte("created_at", range.end_date);
    q = apply(q);
    const { count, error } = await q;
    if (error) throw new ApiError(error.message, 500);
    return count ?? 0;
  };

  const [
    total,
    unread,
    highPriority,
    resolved,
    coverage,
    zeroDose,
    feedback,
    system,
  ] = await Promise.all([
    countWith(),
    countWith((q) => q.eq("is_read", false)),
    countWith((q) => q.eq("priority", "high")),
    countWith((q) => q.eq("is_resolved", true)),
    countWith((q) => q.eq("category", "coverage")),
    countWith((q) => q.eq("category", "zero_dose")),
    countWith((q) => q.eq("category", "feedback")),
    countWith((q) => q.eq("category", "system")),
  ]);

  return {
    total,
    unread,
    high_priority: highPriority,
    resolved,
    categories: {
      all: total,
      coverage,
      zero_dose: zeroDose,
      feedback,
      system,
    },
  };
}

export async function markNotificationRead(
  notificationId: string,
  profileId: string,
): Promise<void> {
  const supabase = getSupabaseClient();

  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq("id", notificationId)
    .eq("profile_id", profileId);

  if (error) throw new ApiError(error.message, 400);
}

export async function markAllNotificationsRead(profileId: string): Promise<void> {
  const supabase = getSupabaseClient();

  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq("profile_id", profileId)
    .eq("is_read", false);

  if (error) throw new ApiError(error.message, 400);
}

export async function resolveNotification(
  notificationId: string,
  profileId: string,
): Promise<void> {
  const supabase = getSupabaseClient();
  const now = new Date().toISOString();

  const { error } = await supabase
    .from("notifications")
    .update({ is_resolved: true, resolved_at: now, is_read: true, read_at: now })
    .eq("id", notificationId)
    .eq("profile_id", profileId);

  if (error) throw new ApiError(error.message, 400);
}

export async function deleteNotification(
  notificationId: string,
  profileId: string,
): Promise<void> {
  const supabase = getSupabaseClient();

  const { error } = await supabase
    .from("notifications")
    .delete()
    .eq("id", notificationId)
    .eq("profile_id", profileId);

  if (error) throw new ApiError(error.message, 400);
}

export async function getUnreadCount(profileId: string): Promise<number> {
  const supabase = getSupabaseClient();

  const { count, error } = await supabase
    .from("notifications")
    .select("*", { count: "exact", head: true })
    .eq("profile_id", profileId)
    .eq("is_read", false);

  if (error) throw new ApiError(error.message, 500);

  return count ?? 0;
}
