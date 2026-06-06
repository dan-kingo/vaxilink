import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import type { CaregiverProfile, CaregiverProfileCreate, CaregiverProfileUpdate } from "../types/caregivers.types.js";

const supabase = getSupabaseClient();

const SELECT_FIELDS =
  "profile_id, household_id, emergency_contact_name, emergency_contact_phone, preferred_language, notes, created_at, updated_at";

export async function createCaregiverProfile(input: CaregiverProfileCreate): Promise<CaregiverProfile> {
  const { data: profile, error: pe } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("id", input.profile_id)
    .maybeSingle();

  if (pe) throw new ApiError(pe.message, 500);
  if (!profile) throw new ApiError("Profile not found", 404);
  if (profile.role !== "caregiver") throw new ApiError("Profile is not a caregiver", 400);

  if (input.household_id) {
    const { data: household, error: he } = await supabase
      .from("households")
      .select("id")
      .eq("id", input.household_id)
      .maybeSingle();
    if (he) throw new ApiError(he.message, 500);
    if (!household) throw new ApiError("Household not found", 404);
  }

  const { data, error } = await supabase
    .from("caregiver_profiles")
    .insert({
      profile_id: input.profile_id,
      household_id: input.household_id ?? null,
      emergency_contact_name: input.emergency_contact_name ?? null,
      emergency_contact_phone: input.emergency_contact_phone ?? null,
      preferred_language: input.preferred_language ?? null,
      notes: input.notes ?? null,
    })
    .select(SELECT_FIELDS)
    .single();

  if (error) {
    if (error.code === "23505") throw new ApiError("Caregiver profile already exists", 409);
    throw new ApiError(error.message, 400);
  }

  return data as CaregiverProfile;
}

export async function getCaregiverProfileById(profileId: string): Promise<CaregiverProfile> {
  const { data, error } = await supabase
    .from("caregiver_profiles")
    .select(SELECT_FIELDS)
    .eq("profile_id", profileId)
    .maybeSingle();

  if (error) throw new ApiError(error.message, 500);
  if (!data) throw new ApiError("Caregiver profile not found", 404);

  return data as CaregiverProfile;
}

export async function listCaregiverProfiles(params: {
  page: number;
  limit: number;
  household_id?: string | undefined;
}) {
  const page = Math.max(1, params.page);
  const limit = Math.min(100, Math.max(1, params.limit));
  const from = (page - 1) * limit;
  const to = page * limit - 1;

  let query = supabase
    .from("caregiver_profiles")
    .select(SELECT_FIELDS, { count: "exact" })
    .order("created_at", { ascending: false });

  if (params.household_id) query = query.eq("household_id", params.household_id);

  const { data, count, error } = await query.range(from, to);

  if (error) throw new ApiError(error.message, 500);
  return {
    data: (data as CaregiverProfile[]) || [],
    total: count || 0,
    page,
    limit,
  };
}

export async function updateCaregiverProfile(profileId: string, updates: CaregiverProfileUpdate): Promise<CaregiverProfile> {
  const safeFields: (keyof CaregiverProfileUpdate)[] = [
    "household_id",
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
    .update(payload)
    .eq("profile_id", profileId)
    .select(SELECT_FIELDS)
    .single();

  if (error) throw new ApiError(error.message, 400);
  return data as CaregiverProfile;
}

export async function deleteCaregiverProfile(profileId: string): Promise<void> {
  const { error } = await supabase
    .from("caregiver_profiles")
    .delete()
    .eq("profile_id", profileId);

  if (error) throw new ApiError(error.message, 400);
}
