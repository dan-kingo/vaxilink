import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import { updateAvatar } from "../../../services/storage.js";
import type { Profile, ProfileUpdate } from "../types/profile.types.js";
import type { AuthProfile } from "../../auth/types/auth.types.js";
import type { CaregiverProfileUpdate } from "../../caregivers/types/caregivers.types.js";
import type { HewProfileUpdate } from "../../hews/types/hews.types.js";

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
    .maybeSingle();

  if (error) throw new ApiError(error.message, 400);
  if (!data) throw new ApiError("Profile not found after update", 404);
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
    .maybeSingle();

  if (error) throw new ApiError(error.message, 400);
  if (!data) throw new ApiError("Profile not found after update", 404);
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
    query = query.or(`full_name.ilike.%${params.q}%,phone.ilike.%${params.q}%`);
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

export async function createMyHousehold(
  profileId: string,
  profile: AuthProfile,
  input: { address_line?: string | null | undefined; latitude?: number | null | undefined; longitude?: number | null | undefined },
) {
  const { data: region } = await supabase
    .from("regions")
    .select("name")
    .eq("id", profile.region_id)
    .maybeSingle();
  if (!region) throw new ApiError("Region not found", 400);

  const prefix = region.name.slice(0, 3).toUpperCase();
  const random = Math.floor(1000 + Math.random() * 9000);
  const household_code = `${prefix}-${random}`;

  const { data: household, error: createError } = await supabase
    .from("households")
    .insert({
      household_code,
      region_id: profile.region_id,
      zone_id: profile.zone_id,
      woreda_id: profile.woreda_id,
      kebele_id: profile.kebele_id,
      address_line: input.address_line ?? null,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
    })
    .select(
      "id, household_code, region_id, zone_id, woreda_id, kebele_id, address_line, latitude, longitude, created_at, updated_at",
    )
    .single();

  if (createError) {
    if (createError.code === "23505") throw new ApiError("Household code already exists, please try again", 409);
    throw new ApiError(createError.message, 400);
  }

  const { error: linkError } = await supabase
    .from("caregiver_profiles")
    .update({ household_id: household.id })
    .eq("profile_id", profileId);

  if (linkError) throw new ApiError(linkError.message, 400);

  return household;
}

export async function updateOwnCaregiverProfile(
  profileId: string,
  updates: CaregiverProfileUpdate,
): Promise<Record<string, unknown>> {
  const safeFields: (keyof CaregiverProfileUpdate)[] = [
    "emergency_contact_name",
    "emergency_contact_phone",
    "preferred_language",
    "notes",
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
    .from("caregiver_profiles")
    .upsert({ profile_id: profileId, ...payload }, { onConflict: "profile_id" })
    .select(
      "profile_id, household_id, emergency_contact_name, emergency_contact_phone, preferred_language, notes, created_at, updated_at",
    )
    .single();

  if (error) throw new ApiError(error.message, 400);
  return data as Record<string, unknown>;
}

export async function updateOwnHewProfile(
  profileId: string,
  updates: HewProfileUpdate,
): Promise<Record<string, unknown>> {
  const safeFields: (keyof HewProfileUpdate)[] = [
    "employee_code",
    "supervisor_name",
    "notes",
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
    .from("hew_profiles")
    .upsert({ profile_id: profileId, ...payload }, { onConflict: "profile_id" })
    .select(
      "profile_id, employee_code, supervisor_name, notes, created_at, updated_at",
    )
    .single();

  if (error) {
    if (error.code === "23505")
      throw new ApiError("Employee code already exists", 409);
    throw new ApiError(error.message, 400);
  }
  return data as Record<string, unknown>;
}

export async function getMyActivityLog(
  profileId: string,
  page: number,
  limit: number,
) {
  const from = (page - 1) * limit;
  const to = page * limit - 1;

  const [homeVisitsRes, followUpsRes] = await Promise.all([
    supabase
      .from("home_visits")
      .select(
        "id, visit_purpose, status, scheduled_for, notes, completed_at, created_at",
      )
      .eq("hew_profile_id", profileId)
      .order("created_at", { ascending: false }),
    supabase
      .from("child_follow_up_visits")
      .select(
        "id, child_id, scheduled_for, status, notes, completed_at, created_at",
      )
      .eq("hew_profile_id", profileId)
      .order("created_at", { ascending: false }),
  ]);

  if (homeVisitsRes.error) throw new ApiError(homeVisitsRes.error.message, 500);
  if (followUpsRes.error) throw new ApiError(followUpsRes.error.message, 500);

  const visits = (homeVisitsRes.data ?? []).map((v) => ({
    id: v.id,
    type: "home_visit" as const,
    title: v.visit_purpose,
    description: v.notes,
    status: v.status,
    date: v.scheduled_for,
    created_at: v.created_at,
  }));

  const followUps = (followUpsRes.data ?? []).map((f) => ({
    id: f.id,
    type: "follow_up" as const,
    title: `Follow-up visit`,
    description: f.notes,
    status: f.status,
    date: f.scheduled_for,
    created_at: f.created_at,
  }));

  const all = [...visits, ...followUps].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );

  const total = all.length;
  const paged = all.slice(from, to + 1);

  return { data: paged, total, page, limit };
}

export async function getMyKebeleAssignments(profileId: string) {
  // Embed the kebele name so clients can show a human label instead of a UUID.
  const { data, error } = await supabase
    .from("hew_kebele_assignments")
    .select("*, kebeles(name)")
    .eq("hew_profile_id", profileId)
    .order("starts_on", { ascending: false });

  if (error) throw new ApiError(error.message, 500);
  return ((data ?? []) as Record<string, unknown>[]).map((row) => {
    const { kebeles, ...rest } = row as { kebeles?: { name?: string } | null };
    return { ...rest, kebele_name: kebeles?.name ?? null };
  });
}

export async function getMyCaregiverAssignments(profileId: string) {
  // Two-hop embed: caregiver_profile_id → caregiver_profiles → profiles.full_name
  // so the HEW sees the caregiver's name rather than a UUID.
  const { data, error } = await supabase
    .from("hew_caregiver_assignments")
    .select("*, caregiver_profiles(profiles(full_name))")
    .eq("hew_profile_id", profileId)
    .order("assigned_at", { ascending: false });

  if (error) throw new ApiError(error.message, 500);
  return ((data ?? []) as Record<string, unknown>[]).map((row) => {
    const { caregiver_profiles, ...rest } = row as {
      caregiver_profiles?: { profiles?: { full_name?: string } | null } | null;
    };
    return { ...rest, caregiver_name: caregiver_profiles?.profiles?.full_name ?? null };
  });
}

export async function uploadProfileAvatar(
  profileId: string,
  buffer: globalThis.Buffer,
  mimeType: string,
): Promise<string> {
  const current = await getProfileById(profileId);
  const url = await updateAvatar(
    profileId,
    buffer,
    mimeType,
    current.avatar_url,
  );

  await supabase
    .from("profiles")
    .update({ avatar_url: url })
    .eq("id", profileId);

  return url;
}
