import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import type { CaregiverProfile, CaregiverProfileUpdate } from "../types/caregivers.types.js";

const supabase = getSupabaseClient();

const SELECT_FIELDS =
  "profile_id, household_id, emergency_contact_name, emergency_contact_phone, preferred_language, notes, created_at, updated_at";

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

  // Inner-join the owning profile so deactivated caregivers (profiles.is_active
  // = false, our soft-delete) are excluded; the embedded flag is stripped below
  // to keep the returned shape unchanged.
  let query = supabase
    .from("caregiver_profiles")
    .select(`${SELECT_FIELDS}, profiles!inner(is_active)`, { count: "exact" })
    .eq("profiles.is_active", true)
    .order("created_at", { ascending: false });

  if (params.household_id) query = query.eq("household_id", params.household_id);

  const { data, count, error } = await query.range(from, to);

  if (error) throw new ApiError(error.message, 500);
  const rows = ((data ?? []) as Record<string, unknown>[]).map(({ profiles, ...rest }) => rest);
  return {
    data: rows as CaregiverProfile[],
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

  if (updates.household_id) {
    const { data: household, error: he } = await supabase
      .from("households")
      .select("id")
      .eq("id", updates.household_id)
      .maybeSingle();
    if (he) throw new ApiError(he.message, 500);
    if (!household) throw new ApiError("Household not found", 404);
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
  // Soft delete: deactivate the account rather than dropping the caregiver
  // extension row, which would lose contact data and detach the children that
  // reference this caregiver. Deactivated caregivers drop out of lists.
  const { error } = await supabase
    .from("profiles")
    .update({ is_active: false })
    .eq("id", profileId)
    .eq("role", "caregiver");

  if (error) throw new ApiError(error.message, 400);
}
