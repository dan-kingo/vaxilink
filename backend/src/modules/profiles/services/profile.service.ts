import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import { updateAvatar } from "../../../services/storage.js";
import type { Profile, ProfileUpdate } from "../types/profile.types.js";

const supabase = getSupabaseClient();

const SELECT_FIELDS =
  "id, role, full_name, phone, avatar_url, region_id, zone_id, woreda_id, kebele_id, is_active, created_at, updated_at";

export async function getProfileById(id: string): Promise<Profile> {
  const { data, error } = await supabase
    .from("profiles")
    .select(SELECT_FIELDS)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new ApiError(error.message, 500);
  if (!data) throw new ApiError("Profile not found", 404);

  return data as Profile;
}

export async function updateOwnProfile(
  id: string,
  updates: ProfileUpdate,
): Promise<Profile> {
  const safeFields: (keyof ProfileUpdate)[] = [
    "full_name",
    "phone",
    "avatar_url",
    "region_id",
    "zone_id",
    "woreda_id",
    "kebele_id",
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
    .from("profiles")
    .update(payload)
    .eq("id", id)
    .select(SELECT_FIELDS)
    .single();

  if (error) throw new ApiError(error.message, 400);
  return data as Profile;
}

export async function adminUpdateProfile(
  id: string,
  updates: Record<string, unknown>,
): Promise<Profile> {
  const allowedFields = [
    "full_name",
    "phone",
    "avatar_url",
    "role",
    "is_active",
    "region_id",
    "zone_id",
    "woreda_id",
    "kebele_id",
  ];

  const payload: Record<string, unknown> = {};
  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      payload[field] = updates[field];
    }
  }

  if (Object.keys(payload).length === 0) {
    throw new ApiError("No valid fields to update", 400);
  }

  const { data, error } = await supabase
    .from("profiles")
    .update(payload)
    .eq("id", id)
    .select(SELECT_FIELDS)
    .single();

  if (error) throw new ApiError(error.message, 400);
  return data as Profile;
}

export async function listProfiles(params: {
  role?: string | undefined;
  is_active?: boolean | undefined;
  q?: string | undefined;
  page: number;
  limit: number;
  region_id?: string | undefined;
  zone_id?: string | undefined;
  woreda_id?: string | undefined;
  kebele_id?: string | undefined;
}) {
  const page = Math.max(1, params.page);
  const limit = Math.min(100, Math.max(1, params.limit));
  const from = (page - 1) * limit;
  const to = page * limit - 1;

  let query = supabase
    .from("profiles")
    .select(SELECT_FIELDS, { count: "exact" })
    .order("created_at", { ascending: false });

  if (params.role) query = query.eq("role", params.role);
  if (params.is_active !== undefined) {
    query = query.eq("is_active", params.is_active);
  }
  if (params.q) {
    query = query.or(
      `full_name.ilike.%${params.q}%,phone.ilike.%${params.q}%`,
    );
  }
  if (params.region_id) query = query.eq("region_id", params.region_id);
  if (params.zone_id) query = query.eq("zone_id", params.zone_id);
  if (params.woreda_id) query = query.eq("woreda_id", params.woreda_id);
  if (params.kebele_id) query = query.eq("kebele_id", params.kebele_id);

  const { data, count, error } = await query.range(from, to);

  if (error) throw new ApiError(error.message, 500);
  return {
    data: (data as Profile[]) || [],
    total: count || 0,
    page,
    limit,
  };
}

export async function deactivateProfile(id: string): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .update({ is_active: false })
    .eq("id", id);

  if (error) throw new ApiError(error.message, 400);
}

export async function uploadProfileAvatar(
  profileId: string,
  buffer: globalThis.Buffer,
  mimeType: string,
): Promise<string> {
  const current = await getProfileById(profileId);
  const url = await updateAvatar(profileId, buffer, mimeType, current.avatar_url);

  await supabase
    .from("profiles")
    .update({ avatar_url: url })
    .eq("id", profileId);

  return url;
}
