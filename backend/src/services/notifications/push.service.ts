import { Expo } from "expo-server-sdk";
import type { ExpoPushMessage, ExpoPushTicket } from "expo-server-sdk";
import { getSupabaseClient } from "../../database/index.js";
import config from "../../config/index.js";

// Pass the access token only when set. Without it, pushes still send (fine until
// you enable "Enhanced Security for Push Notifications" in your Expo account,
// after which the token becomes required).
const expo = new Expo(
  config.expoAccessToken ? { accessToken: config.expoAccessToken } : {},
);

type PushPayload = {
  title: string;
  body: string;
  data?: Record<string, unknown>;
};

export async function sendPushToProfile(
  profileId: string,
  payload: PushPayload,
): Promise<void> {
  const supabase = getSupabaseClient();

  const { data: tokens, error } = await supabase
    .from("push_tokens")
    .select("token")
    .eq("profile_id", profileId)
    .eq("is_active", true);

  if (error || !tokens || tokens.length === 0) return;

  const messages: ExpoPushMessage[] = [];

  for (const row of tokens) {
    if (!Expo.isExpoPushToken(row.token)) continue;

    messages.push({
      to: row.token,
      sound: "default",
      title: payload.title,
      body: payload.body,
      data: (payload.data ?? {}) as Record<string, unknown>,
    });
  }

  if (messages.length === 0) return;

  const chunks = expo.chunkPushNotifications(messages);
  const tickets: ExpoPushTicket[] = [];

  for (const chunk of chunks) {
    try {
      const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
      tickets.push(...ticketChunk);
    } catch {
      // log and continue
    }
  }

  // Optionally handle invalid tokens from receipts later
  for (const ticket of tickets) {
    if (ticket.status === "error" && ticket.details?.error === "DeviceNotRegistered") {
      await supabase
        .from("push_tokens")
        .update({ is_active: false })
        .eq("token", ticket.details?.expoPushToken ?? "");
    }
  }
}

export async function sendPushBulk(
  profileIds: string[],
  payload: PushPayload,
): Promise<void> {
  const supabase = getSupabaseClient();

  const { data: tokens, error } = await supabase
    .from("push_tokens")
    .select("profile_id, token")
    .in("profile_id", profileIds)
    .eq("is_active", true);

  if (error || !tokens || tokens.length === 0) return;

  const messages: ExpoPushMessage[] = [];

  for (const row of tokens) {
    if (!Expo.isExpoPushToken(row.token)) continue;

    messages.push({
      to: row.token,
      sound: "default",
      title: payload.title,
      body: payload.body,
      data: (payload.data ?? {}) as Record<string, unknown>,
    });
  }

  if (messages.length === 0) return;

  const chunks = expo.chunkPushNotifications(messages);

  for (const chunk of chunks) {
    try {
      await expo.sendPushNotificationsAsync(chunk);
    } catch {
      // log and continue
    }
  }
}

export async function registerPushToken(
  profileId: string,
  token: string,
  platform: string = "unknown",
): Promise<void> {
  const supabase = getSupabaseClient();

  const { error } = await supabase.from("push_tokens").upsert(
    {
      profile_id: profileId,
      token,
      platform,
      is_active: true,
    },
    {
      onConflict: "profile_id, token",
      ignoreDuplicates: false,
    },
  );

  if (error) throw error;
}

export async function unregisterPushToken(
  profileId: string,
  token: string,
): Promise<void> {
  const supabase = getSupabaseClient();

  await supabase
    .from("push_tokens")
    .update({ is_active: false })
    .eq("profile_id", profileId)
    .eq("token", token);
}
