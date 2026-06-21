import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import { uploadChildPhoto as storageUploadChildPhoto, deleteChildPhotoByUrl } from "../../../services/storage.js";
import type { Child, ChildCreate, ChildUpdate } from "../types/children.types.js";

const supabase = getSupabaseClient();

const SELECT_FIELDS =
  "id, caregiver_profile_id, household_id, region_id, zone_id, woreda_id, kebele_id, first_name, last_name, sex, date_of_birth, birth_facility_id, registration_source, photo_url, is_active, created_by_profile_id, created_at, updated_at";

async function verifyAreaChain(region_id: string, zone_id: string, woreda_id: string, kebele_id: string): Promise<void> {
  const { data: kebele, error: ke } = await supabase
    .from("kebeles")
    .select("woreda_id")
    .eq("id", kebele_id)
    .maybeSingle();

  if (ke) throw new ApiError(ke.message, 500);
  if (!kebele) throw new ApiError("kebele_id not found", 400);
  if (kebele.woreda_id !== woreda_id) throw new ApiError("kebele_id does not belong to given woreda_id", 400);

  const { data: woreda, error: we } = await supabase
    .from("woredas")
    .select("zone_id")
    .eq("id", woreda_id)
    .maybeSingle();

  if (we) throw new ApiError(we.message, 500);
  if (!woreda) throw new ApiError("woreda_id not found", 400);
  if (woreda.zone_id !== zone_id) throw new ApiError("woreda_id does not belong to given zone_id", 400);

  const { data: zone, error: ze } = await supabase
    .from("zones")
    .select("region_id")
    .eq("id", zone_id)
    .maybeSingle();

  if (ze) throw new ApiError(ze.message, 500);
  if (!zone) throw new ApiError("zone_id not found", 400);
  if (zone.region_id !== region_id) throw new ApiError("zone_id does not belong to given region_id", 400);
}

export async function listMyChildren(
  profileId: string,
  role: string,
): Promise<Child[]> {
  if (role === "caregiver") {
    const { data, error } = await supabase
      .from("children")
      .select("id, caregiver_profile_id, first_name, last_name, sex, date_of_birth, photo_url, is_active")
      .eq("caregiver_profile_id", profileId)
      .order("created_at", { ascending: false });

    if (error) throw new ApiError(error.message, 500);
    return (data ?? []) as Child[];
  }

  if (role === "hew") {
    const { data: kebeleIds, error: ke } = await supabase
      .from("hew_kebele_assignments")
      .select("kebele_id")
      .eq("hew_profile_id", profileId);

    if (ke) throw new ApiError(ke.message, 500);

    const kebeles = (kebeleIds ?? []).map((k) => k.kebele_id);

    if (kebeles.length === 0) return [];

    const { data, error } = await supabase
      .from("children")
      .select("id, caregiver_profile_id, first_name, last_name, sex, date_of_birth, photo_url, is_active")
      .in("kebele_id", kebeles)
      .order("created_at", { ascending: false });

    if (error) throw new ApiError(error.message, 500);
    return (data ?? []) as Child[];
  }

  return [];
}

async function verifyCaregiverProfile(caregiverProfileId: string): Promise<void> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("id", caregiverProfileId)
    .maybeSingle();

  if (error) throw new ApiError(error.message, 500);
  if (!data) throw new ApiError("caregiver_profile_id not found", 400);
  if (data.role !== "caregiver") throw new ApiError("caregiver_profile_id must reference a caregiver", 400);
}

export async function createChild(input: ChildCreate, createdByProfileId: string | undefined): Promise<Child> {
  await verifyAreaChain(input.region_id, input.zone_id, input.woreda_id, input.kebele_id);

  // Validate the caregiver link when present so children can't be attributed to
  // a nonexistent profile or a non-caregiver (G19 partial — full reassignment in Phase 5).
  if (input.caregiver_profile_id) {
    await verifyCaregiverProfile(input.caregiver_profile_id);
  }

  const { data, error } = await supabase
    .from("children")
    .insert({
      caregiver_profile_id: input.caregiver_profile_id ?? null,
      household_id: input.household_id ?? null,
      region_id: input.region_id,
      zone_id: input.zone_id,
      woreda_id: input.woreda_id,
      kebele_id: input.kebele_id,
      first_name: input.first_name,
      last_name: input.last_name ?? null,
      sex: input.sex,
      date_of_birth: input.date_of_birth,
      birth_facility_id: input.birth_facility_id ?? null,
      registration_source: input.registration_source ?? "mobile",
      photo_url: input.photo_url ?? null,
      created_by_profile_id: createdByProfileId ?? null,
    })
    .select(SELECT_FIELDS)
    .single();

  if (error) throw new ApiError(error.message, 400);

  return data as Child;
}

export async function getChildById(id: string): Promise<Child> {
  const { data, error } = await supabase
    .from("children")
    .select(SELECT_FIELDS)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new ApiError(error.message, 500);
  if (!data) throw new ApiError("Child not found", 404);

  return data as Child;
}

export async function listChildren(params: {
  page: number;
  limit: number;
  caregiver_profile_id?: string | undefined;
  region_id?: string | undefined;
  zone_id?: string | undefined;
  woreda_id?: string | undefined;
  kebele_id?: string | undefined;
  // Access scoping (enforced by the controller from req.user):
  //  - restrictCaregiverId: caregivers only ever see their own children.
  //  - restrictKebeleIds: HEWs only see children in their assigned kebeles
  //    (an empty array means "no assigned kebeles" → no results).
  restrictCaregiverId?: string | undefined;
  restrictKebeleIds?: string[] | undefined;
}) {
  const page = Math.max(1, params.page);
  const limit = Math.min(100, Math.max(1, params.limit));
  const from = (page - 1) * limit;
  const to = page * limit - 1;

  let query = supabase
    .from("children")
    .select(SELECT_FIELDS, { count: "exact" })
    .order("created_at", { ascending: false });

  // Mandatory access scoping takes precedence over caller-supplied filters.
  if (params.restrictCaregiverId) query = query.eq("caregiver_profile_id", params.restrictCaregiverId);
  if (params.restrictKebeleIds) {
    if (params.restrictKebeleIds.length === 0) {
      return { data: [], total: 0, page, limit };
    }
    query = query.in("kebele_id", params.restrictKebeleIds);
  }

  if (params.caregiver_profile_id) query = query.eq("caregiver_profile_id", params.caregiver_profile_id);
  if (params.region_id) query = query.eq("region_id", params.region_id);
  if (params.zone_id) query = query.eq("zone_id", params.zone_id);
  if (params.woreda_id) query = query.eq("woreda_id", params.woreda_id);
  if (params.kebele_id) query = query.eq("kebele_id", params.kebele_id);

  const { data, count, error } = await query.range(from, to);

  if (error) throw new ApiError(error.message, 500);
  return {
    data: (data as Child[]) || [],
    total: count || 0,
    page,
    limit,
  };
}

export async function updateChild(id: string, updates: ChildUpdate): Promise<Child> {
  const safeFields: (keyof ChildUpdate)[] = [
    "first_name",
    "last_name",
    "household_id",
    "photo_url",
    "is_active",
    "caregiver_profile_id",
  ];

  // Reassignment must reference a real caregiver profile (the controller already
  // restricts who may send this field).
  if (updates.caregiver_profile_id !== undefined) {
    await verifyCaregiverProfile(updates.caregiver_profile_id);
  }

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
    .from("children")
    .update(payload)
    .eq("id", id)
    .select(SELECT_FIELDS)
    .maybeSingle();

  if (error) throw new ApiError(error.message, 400);
  if (!data) throw new ApiError("Child not found", 404);
  return data as Child;
}

export async function updateChildPhoto(
  childId: string,
  photoUrl: string,
): Promise<void> {
  const { data: updated, error } = await supabase
    .from("children")
    .update({ photo_url: photoUrl })
    .eq("id", childId)
    .select("id");

  if (error) throw new ApiError(error.message, 400);
  if (!updated || updated.length === 0) {
    throw new ApiError("Child not found", 404);
  }
}

export async function deactivateChild(id: string): Promise<void> {
  const { error } = await supabase
    .from("children")
    .update({ is_active: false })
    .eq("id", id);

  if (error) throw new ApiError(error.message, 400);
}

export async function uploadChildPhoto(
  childId: string,
  buffer: globalThis.Buffer,
  mimeType: string,
): Promise<string> {
  const child = await getChildById(childId);
  const url = await storageUploadChildPhoto(childId, buffer as globalThis.Buffer, mimeType, child.photo_url);

  try {
    await updateChildPhoto(childId, url);
  } catch (err) {
    await deleteChildPhotoByUrl(url).catch(() => {});
    throw err;
  }

  return url;
}
