import { getSupabaseClient } from "../../database/index.js";

type InAppPayload = {
  title: string;
  body: string;
  data?: Record<string, unknown>;
};

export async function sendInAppNotification(
  profileId: string,
  payload: InAppPayload,
): Promise<void> {
  const supabase = getSupabaseClient();

  const { error } = await supabase.from("notifications").insert({
    profile_id: profileId,
    title: payload.title,
    body: payload.body,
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
    data: payload.data ?? {},
  }));

  const { error } = await supabase.from("notifications").insert(rows);

  if (error) throw error;
}

export async function getNotifications(
  profileId: string,
  page: number = 1,
  limit: number = 10,
) {
  const supabase = getSupabaseClient();

  const from = (page - 1) * limit;
  const to = page * limit - 1;

  const { data, count, error } = await supabase
    .from("notifications")
    .select("*", { count: "exact" })
    .eq("profile_id", profileId)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) throw error;

  return {
    data: data ?? [],
    total: count ?? 0,
    page,
    limit,
  };
}

export async function markNotificationRead(
  notificationId: string,
  profileId: string,
): Promise<void> {
  const supabase = getSupabaseClient();

  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", notificationId)
    .eq("profile_id", profileId);

  if (error) throw error;
}

export async function markAllNotificationsRead(profileId: string): Promise<void> {
  const supabase = getSupabaseClient();

  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("profile_id", profileId)
    .eq("is_read", false);

  if (error) throw error;
}

export async function getUnreadCount(profileId: string): Promise<number> {
  const supabase = getSupabaseClient();

  const { count, error } = await supabase
    .from("notifications")
    .select("*", { count: "exact", head: true })
    .eq("profile_id", profileId)
    .eq("is_read", false);

  if (error) throw error;

  return count ?? 0;
}
