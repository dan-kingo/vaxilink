import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import type { Household, HouseholdCreate, HouseholdUpdate } from "../types/households.types.js";

const supabase = getSupabaseClient();

const SELECT_FIELDS =
  "id, household_code, region_id, zone_id, woreda_id, kebele_id, address_line, latitude, longitude, is_active, created_at, updated_at";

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

export async function createHousehold(input: HouseholdCreate): Promise<Household> {
  await verifyAreaChain(input.region_id, input.zone_id, input.woreda_id, input.kebele_id);

  const { data, error } = await supabase
    .from("households")
    .insert({
      household_code: input.household_code,
      region_id: input.region_id,
      zone_id: input.zone_id,
      woreda_id: input.woreda_id,
      kebele_id: input.kebele_id,
      address_line: input.address_line ?? null,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
    })
    .select(SELECT_FIELDS)
    .single();

  if (error) {
    if (error.code === "23505") throw new ApiError("Household code already exists", 409);
    throw new ApiError(error.message, 400);
  }

  return data as Household;
}

export async function getHouseholdById(id: string): Promise<Household> {
  const { data, error } = await supabase
    .from("households")
    .select(SELECT_FIELDS)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new ApiError(error.message, 500);
  if (!data) throw new ApiError("Household not found", 404);

  return data as Household;
}

export async function listHouseholds(params: {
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
    .from("households")
    .select(SELECT_FIELDS, { count: "exact" })
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (params.q) query = query.ilike("household_code", `%${params.q}%`);
  if (params.region_id) query = query.eq("region_id", params.region_id);
  if (params.zone_id) query = query.eq("zone_id", params.zone_id);
  if (params.woreda_id) query = query.eq("woreda_id", params.woreda_id);
  if (params.kebele_id) query = query.eq("kebele_id", params.kebele_id);

  const { data, count, error } = await query.range(from, to);

  if (error) throw new ApiError(error.message, 500);
  return {
    data: (data as Household[]) || [],
    total: count || 0,
    page,
    limit,
  };
}

export async function updateHousehold(id: string, updates: HouseholdUpdate): Promise<Household> {
  const safeFields: (keyof HouseholdUpdate)[] = [
    "household_code",
    "address_line",
    "latitude",
    "longitude",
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
    .from("households")
    .update(payload)
    .eq("id", id)
    .select(SELECT_FIELDS)
    .single();

  if (error) {
    if (error.code === "23505") throw new ApiError("Household code already exists", 409);
    throw new ApiError(error.message, 400);
  }

  return data as Household;
}

export async function deleteHousehold(id: string): Promise<void> {
  // Soft delete: keep the row so children/caregivers referencing it are not
  // orphaned; lists filter is_active = true by default.
  const { error } = await supabase
    .from("households")
    .update({ is_active: false })
    .eq("id", id);

  if (error) throw new ApiError(error.message, 400);
}
