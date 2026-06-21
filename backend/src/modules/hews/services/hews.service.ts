import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import type {
  HewProfile,
  HewProfileUpdate,
  HewKebeleAssignment,
  HewCaregiverAssignment,
} from "../types/hews.types.js";

const supabase = getSupabaseClient();

const HEW_SELECT_FIELDS =
  "profile_id, employee_code, supervisor_name, notes, created_at, updated_at";

const KEBELE_ASSIGNMENT_SELECT_FIELDS =
  "id, hew_profile_id, kebele_id, is_primary, starts_on, ends_on, created_at, updated_at";

const CAREGIVER_ASSIGNMENT_SELECT_FIELDS =
  "id, hew_profile_id, caregiver_profile_id, assigned_by_profile_id, status, assigned_at, notes, created_at, updated_at";

// --- HEW Profile CRUD ---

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

  // Inner-join the owning profile so deactivated HEWs (profiles.is_active =
  // false, our soft-delete) are excluded; the embedded flag is stripped below.
  let query = supabase
    .from("hew_profiles")
    .select(`${HEW_SELECT_FIELDS}, profiles!inner(is_active)`, { count: "exact" })
    .eq("profiles.is_active", true)
    .order("created_at", { ascending: false });

  if (params.q) query = query.ilike("employee_code", `%${params.q}%`);

  const { data, count, error } = await query.range(from, to);

  if (error) throw new ApiError(error.message, 500);
  const rows = ((data ?? []) as Record<string, unknown>[]).map(({ profiles, ...rest }) => rest);
  return {
    data: rows as HewProfile[],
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
  // Soft delete: deactivate the account rather than dropping the HEW extension
  // row, which would cascade-delete their kebele/caregiver assignments. A
  // deactivated HEW drops out of lists.
  const { error } = await supabase
    .from("profiles")
    .update({ is_active: false })
    .eq("id", profileId)
    .eq("role", "hew");

  if (error) throw new ApiError(error.message, 400);
}

// --- Kebele Assignments (read-only, auto-created on HEW registration) ---

export async function listKebeleAssignments(hewProfileId: string): Promise<HewKebeleAssignment[]> {
  const { data, error } = await supabase
    .from("hew_kebele_assignments")
    .select(KEBELE_ASSIGNMENT_SELECT_FIELDS)
    .eq("hew_profile_id", hewProfileId)
    .order("starts_on", { ascending: false });

  if (error) throw new ApiError(error.message, 500);
  return (data as HewKebeleAssignment[]) || [];
}

// --- Kebele Assignments (admin-managed lifecycle) ---

/**
 * Link every active caregiver in `kebeleId` to the HEW. Idempotent via the
 * unique (hew_profile_id, caregiver_profile_id) constraint. Mirrors the one-time
 * link done at caregiver registration (auth.service), but in the other direction
 * so a HEW newly assigned to a kebele picks up the caregivers already there.
 * Returns the number of caregivers linked.
 */
export async function reconcileKebeleCaregivers(
  hewProfileId: string,
  kebeleId: string,
  assignedByProfileId?: string | null,
): Promise<number> {
  const { data: caregivers, error } = await supabase
    .from("profiles")
    .select("id")
    .eq("role", "caregiver")
    .eq("kebele_id", kebeleId)
    .eq("is_active", true);

  if (error) throw new ApiError(error.message, 500);
  if (!caregivers || caregivers.length === 0) return 0;

  const rows = caregivers.map((c) => ({
    hew_profile_id: hewProfileId,
    caregiver_profile_id: c.id as string,
    assigned_by_profile_id: assignedByProfileId ?? null,
  }));

  const { error: upsertError } = await supabase
    .from("hew_caregiver_assignments")
    .upsert(rows, { onConflict: "hew_profile_id,caregiver_profile_id" });

  if (upsertError) throw new ApiError(upsertError.message, 400);
  return rows.length;
}

export async function createKebeleAssignment(
  hewProfileId: string,
  input: { kebele_id: string; is_primary?: boolean | undefined; starts_on?: string | undefined },
  assignedByProfileId?: string | null,
): Promise<{ assignment: HewKebeleAssignment; linked_caregivers: number }> {
  // Validate the HEW and kebele exist before assigning.
  await getHewProfileById(hewProfileId);

  const { data: kebele, error: kebeleError } = await supabase
    .from("kebeles")
    .select("id")
    .eq("id", input.kebele_id)
    .maybeSingle();
  if (kebeleError) throw new ApiError(kebeleError.message, 500);
  if (!kebele) throw new ApiError("kebele_id not found", 400);

  const { data, error } = await supabase
    .from("hew_kebele_assignments")
    .insert({
      hew_profile_id: hewProfileId,
      kebele_id: input.kebele_id,
      is_primary: input.is_primary ?? false,
      starts_on: input.starts_on ?? new Date().toISOString().split("T")[0],
    })
    .select(KEBELE_ASSIGNMENT_SELECT_FIELDS)
    .single();

  if (error) {
    if (error.code === "23505") throw new ApiError("HEW is already assigned to this kebele on that start date", 409);
    throw new ApiError(error.message, 400);
  }

  const linked = await reconcileKebeleCaregivers(hewProfileId, input.kebele_id, assignedByProfileId);

  return { assignment: data as HewKebeleAssignment, linked_caregivers: linked };
}

/** End-date a kebele assignment (preserves history rather than hard-deleting). */
export async function endKebeleAssignment(
  hewProfileId: string,
  assignmentId: string,
  endsOn?: string | undefined,
): Promise<HewKebeleAssignment> {
  const { data, error } = await supabase
    .from("hew_kebele_assignments")
    .update({ ends_on: endsOn ?? new Date().toISOString().split("T")[0] })
    .eq("id", assignmentId)
    .eq("hew_profile_id", hewProfileId)
    .select(KEBELE_ASSIGNMENT_SELECT_FIELDS)
    .maybeSingle();

  if (error) throw new ApiError(error.message, 400);
  if (!data) throw new ApiError("Kebele assignment not found", 404);
  return data as HewKebeleAssignment;
}

// --- Caregiver Assignments (admin-managed lifecycle) ---

export async function listCaregiverAssignments(hewProfileId: string): Promise<HewCaregiverAssignment[]> {
  const { data, error } = await supabase
    .from("hew_caregiver_assignments")
    .select(CAREGIVER_ASSIGNMENT_SELECT_FIELDS)
    .eq("hew_profile_id", hewProfileId)
    .order("assigned_at", { ascending: false });

  if (error) throw new ApiError(error.message, 500);
  return (data as HewCaregiverAssignment[]) || [];
}

export async function createCaregiverAssignment(
  hewProfileId: string,
  input: { caregiver_profile_id: string; notes?: string | null | undefined },
  assignedByProfileId?: string | null,
): Promise<HewCaregiverAssignment> {
  await getHewProfileById(hewProfileId);

  const { data: caregiver, error: caregiverError } = await supabase
    .from("caregiver_profiles")
    .select("profile_id")
    .eq("profile_id", input.caregiver_profile_id)
    .maybeSingle();
  if (caregiverError) throw new ApiError(caregiverError.message, 500);
  if (!caregiver) throw new ApiError("caregiver_profile_id not found", 400);

  const { data, error } = await supabase
    .from("hew_caregiver_assignments")
    .upsert(
      {
        hew_profile_id: hewProfileId,
        caregiver_profile_id: input.caregiver_profile_id,
        assigned_by_profile_id: assignedByProfileId ?? null,
        status: "active",
        notes: input.notes ?? null,
      },
      { onConflict: "hew_profile_id,caregiver_profile_id" },
    )
    .select(CAREGIVER_ASSIGNMENT_SELECT_FIELDS)
    .single();

  if (error) throw new ApiError(error.message, 400);
  return data as HewCaregiverAssignment;
}

/** Deactivate a caregiver assignment (status → inactive) rather than deleting. */
export async function removeCaregiverAssignment(
  hewProfileId: string,
  assignmentId: string,
): Promise<HewCaregiverAssignment> {
  const { data, error } = await supabase
    .from("hew_caregiver_assignments")
    .update({ status: "inactive" })
    .eq("id", assignmentId)
    .eq("hew_profile_id", hewProfileId)
    .select(CAREGIVER_ASSIGNMENT_SELECT_FIELDS)
    .maybeSingle();

  if (error) throw new ApiError(error.message, 400);
  if (!data) throw new ApiError("Caregiver assignment not found", 404);
  return data as HewCaregiverAssignment;
}
