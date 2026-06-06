import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import type {
  HewProfile,
  HewProfileCreate,
  HewProfileUpdate,
  HewKebeleAssignment,
  HewKebeleAssignmentCreate,
  HewKebeleAssignmentUpdate,
  HewCaregiverAssignment,
  HewCaregiverAssignmentCreate,
  HewCaregiverAssignmentUpdate,
} from "../types/hews.types.js";

const supabase = getSupabaseClient();

const HEW_SELECT_FIELDS =
  "profile_id, employee_code, supervisor_name, notes, created_at, updated_at";

const KEBELE_ASSIGNMENT_SELECT_FIELDS =
  "id, hew_profile_id, kebele_id, is_primary, starts_on, ends_on, created_at, updated_at";

const CAREGIVER_ASSIGNMENT_SELECT_FIELDS =
  "id, hew_profile_id, caregiver_profile_id, assigned_by_profile_id, status, assigned_at, notes, created_at, updated_at";

// --- HEW Profile CRUD ---

export async function createHewProfile(input: HewProfileCreate): Promise<HewProfile> {
  const { data: profile, error: pe } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("id", input.profile_id)
    .maybeSingle();

  if (pe) throw new ApiError(pe.message, 500);
  if (!profile) throw new ApiError("Profile not found", 404);
  if (profile.role !== "hew") throw new ApiError("Profile is not a HEW", 400);

  const { data, error } = await supabase
    .from("hew_profiles")
    .insert({
      profile_id: input.profile_id,
      employee_code: input.employee_code,
      supervisor_name: input.supervisor_name ?? null,
      notes: input.notes ?? null,
    })
    .select(HEW_SELECT_FIELDS)
    .single();

  if (error) {
    if (error.code === "23505") throw new ApiError("Employee code already exists", 409);
    throw new ApiError(error.message, 400);
  }

  return data as HewProfile;
}

export async function getHewProfileById(profileId: string): Promise<HewProfile> {
  const { data, error } = await supabase
    .from("hew_profiles")
    .select(HEW_SELECT_FIELDS)
    .eq("profile_id", profileId)
    .maybeSingle();

  if (error) throw new ApiError(error.message, 500);
  if (!data) throw new ApiError("HEW profile not found", 404);

  return data as HewProfile;
}

export async function listHewProfiles(params: {
  page: number;
  limit: number;
  q?: string | undefined;
}) {
  const page = Math.max(1, params.page);
  const limit = Math.min(100, Math.max(1, params.limit));
  const from = (page - 1) * limit;
  const to = page * limit - 1;

  let query = supabase
    .from("hew_profiles")
    .select(HEW_SELECT_FIELDS, { count: "exact" })
    .order("created_at", { ascending: false });

  if (params.q) query = query.ilike("employee_code", `%${params.q}%`);

  const { data, count, error } = await query.range(from, to);

  if (error) throw new ApiError(error.message, 500);
  return {
    data: (data as HewProfile[]) || [],
    total: count || 0,
    page,
    limit,
  };
}

export async function updateHewProfile(profileId: string, updates: HewProfileUpdate): Promise<HewProfile> {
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
    .update(payload)
    .eq("profile_id", profileId)
    .select(HEW_SELECT_FIELDS)
    .single();

  if (error) {
    if (error.code === "23505") throw new ApiError("Employee code already exists", 409);
    throw new ApiError(error.message, 400);
  }

  return data as HewProfile;
}

export async function deleteHewProfile(profileId: string): Promise<void> {
  const { error } = await supabase
    .from("hew_profiles")
    .delete()
    .eq("profile_id", profileId);

  if (error) throw new ApiError(error.message, 400);
}

// --- Kebele Assignments ---

export async function createKebeleAssignment(
  hewProfileId: string,
  input: HewKebeleAssignmentCreate,
): Promise<HewKebeleAssignment> {
  const { data, error } = await supabase
    .from("hew_kebele_assignments")
    .insert({
      hew_profile_id: hewProfileId,
      kebele_id: input.kebele_id,
      is_primary: input.is_primary ?? true,
      starts_on: input.starts_on ?? new Date().toISOString().split("T")[0]!,
      ends_on: input.ends_on ?? null,
    })
    .select(KEBELE_ASSIGNMENT_SELECT_FIELDS)
    .single();

  if (error) {
    if (error.code === "23505") throw new ApiError("Assignment already exists for this HEW and kebele", 409);
    throw new ApiError(error.message, 400);
  }

  return data as HewKebeleAssignment;
}

export async function listKebeleAssignments(hewProfileId: string): Promise<HewKebeleAssignment[]> {
  const { data, error } = await supabase
    .from("hew_kebele_assignments")
    .select(KEBELE_ASSIGNMENT_SELECT_FIELDS)
    .eq("hew_profile_id", hewProfileId)
    .order("starts_on", { ascending: false });

  if (error) throw new ApiError(error.message, 500);
  return (data as HewKebeleAssignment[]) || [];
}

export async function updateKebeleAssignment(
  id: string,
  updates: HewKebeleAssignmentUpdate,
): Promise<HewKebeleAssignment> {
  const payload: Record<string, unknown> = {};
  if (updates.is_primary !== undefined) payload.is_primary = updates.is_primary;
  if (updates.ends_on !== undefined) payload.ends_on = updates.ends_on;

  if (Object.keys(payload).length === 0) {
    throw new ApiError("No valid fields to update", 400);
  }

  const { data, error } = await supabase
    .from("hew_kebele_assignments")
    .update(payload)
    .eq("id", id)
    .select(KEBELE_ASSIGNMENT_SELECT_FIELDS)
    .single();

  if (error) throw new ApiError(error.message, 400);
  return data as HewKebeleAssignment;
}

// --- Caregiver Assignments ---

export async function createCaregiverAssignment(
  hewProfileId: string,
  input: HewCaregiverAssignmentCreate,
  assignedBy: string,
): Promise<HewCaregiverAssignment> {
  const { data: caregiverProfile, error: cpe } = await supabase
    .from("profiles")
    .select("kebele_id")
    .eq("id", input.caregiver_profile_id)
    .maybeSingle();

  if (cpe) throw new ApiError(cpe.message, 500);
  if (!caregiverProfile) throw new ApiError("Caregiver profile not found", 404);

  const { data: hewAssignments, error: hae } = await supabase
    .from("hew_kebele_assignments")
    .select("kebele_id")
    .eq("hew_profile_id", hewProfileId)
    .or(`ends_on.is.null,ends_on.gte.${new Date().toISOString().split("T")[0]}`);

  if (hae) throw new ApiError(hae.message, 500);

  const hasAccess = hewAssignments?.some(
    (a: { kebele_id: string }) => a.kebele_id === caregiverProfile.kebele_id,
  );

  if (!hasAccess) {
    throw new ApiError(
      "HEW is not assigned to the caregiver's kebele or has no active assignment",
      403,
    );
  }

  const { data, error } = await supabase
    .from("hew_caregiver_assignments")
    .insert({
      hew_profile_id: hewProfileId,
      caregiver_profile_id: input.caregiver_profile_id,
      assigned_by_profile_id: assignedBy,
      notes: input.notes ?? null,
    })
    .select(CAREGIVER_ASSIGNMENT_SELECT_FIELDS)
    .single();

  if (error) {
    if (error.code === "23505") throw new ApiError("Assignment already exists for this HEW and caregiver", 409);
    throw new ApiError(error.message, 400);
  }

  return data as HewCaregiverAssignment;
}

export async function listCaregiverAssignments(hewProfileId: string): Promise<HewCaregiverAssignment[]> {
  const { data, error } = await supabase
    .from("hew_caregiver_assignments")
    .select(CAREGIVER_ASSIGNMENT_SELECT_FIELDS)
    .eq("hew_profile_id", hewProfileId)
    .order("assigned_at", { ascending: false });

  if (error) throw new ApiError(error.message, 500);
  return (data as HewCaregiverAssignment[]) || [];
}

export async function updateCaregiverAssignment(
  id: string,
  updates: HewCaregiverAssignmentUpdate,
): Promise<HewCaregiverAssignment> {
  const payload: Record<string, unknown> = {};
  if (updates.status !== undefined) payload.status = updates.status;
  if (updates.notes !== undefined) payload.notes = updates.notes;

  if (Object.keys(payload).length === 0) {
    throw new ApiError("No valid fields to update", 400);
  }

  const { data, error } = await supabase
    .from("hew_caregiver_assignments")
    .update(payload)
    .eq("id", id)
    .select(CAREGIVER_ASSIGNMENT_SELECT_FIELDS)
    .single();

  if (error) throw new ApiError(error.message, 400);
  return data as HewCaregiverAssignment;
}
