import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import type { Region, Zone, Woreda, Kebele } from "../types/locations.types.js";

const supabase = getSupabaseClient();

export async function listRegions(): Promise<Region[]> {
  const { data, error } = await supabase
    .from("regions")
    .select("id, code, name, is_active")
    .order("name", { ascending: true });

  if (error) throw new ApiError(error.message, 500);
  return data as Region[];
}

export async function listZones(filter: {
  regionId?: string | undefined;
  regionCode?: string | undefined;
}): Promise<Zone[]> {
  let regionId = filter.regionId;
  if (!regionId && filter.regionCode) {
    const { data: r, error: re } = await supabase
      .from("regions")
      .select("id")
      .eq("code", filter.regionCode)
      .maybeSingle();
    if (re) throw new ApiError(re.message, 500);
    if (!r) return [];
    regionId = r.id;
  }

  const query = supabase
    .from("zones")
    .select("id, region_id, code, name, is_active")
    .order("name", { ascending: true });
  if (regionId) query.eq("region_id", regionId);

  const { data, error } = await query;
  if (error) throw new ApiError(error.message, 500);
  return data as Zone[];
}

export async function listWoredas(params: {
  zoneId?: string | undefined;
  zoneCode?: string | undefined;
  q?: string | undefined;
  page?: number | undefined;
  limit?: number | undefined;
}) {
  let zoneId = params.zoneId;
  if (!zoneId && params.zoneCode) {
    const { data: z, error: ze } = await supabase
      .from("zones")
      .select("id")
      .eq("code", params.zoneCode)
      .maybeSingle();
    if (ze) throw new ApiError(ze.message, 500);
    if (!z) return { data: [], total: 0 };
    zoneId = z.id;
  }

  const page = params.page && params.page > 0 ? params.page : 1;
  const limit = params.limit && params.limit > 0 ? params.limit : 20;
  const from = (page - 1) * limit;
  const to = page * limit - 1;

  let query = supabase
    .from("woredas")
    .select("id, zone_id, code, name, is_active", { count: "exact" })
    .order("name", { ascending: true });
  if (zoneId) query = query.eq("zone_id", zoneId);
  if (params.q) query = query.ilike("name", `%${params.q}%`);

  const { data, count, error } = await query.range(from, to);
  if (error) throw new ApiError(error.message, 500);
  return { data: (data as Woreda[]) || [], total: count || 0, page, limit };
}

export async function listKebeles(params: {
  woredaId?: string | undefined;
  woredaCode?: string | undefined;
  q?: string | undefined;
  page?: number | undefined;
  limit?: number | undefined;
}) {
  let woredaId = params.woredaId;
  if (!woredaId && params.woredaCode) {
    const { data: w, error: we } = await supabase
      .from("woredas")
      .select("id")
      .eq("code", params.woredaCode)
      .maybeSingle();
    if (we) throw new ApiError(we.message, 500);
    if (!w) return { data: [], total: 0 };
    woredaId = w.id;
  }

  const page = params.page && params.page > 0 ? params.page : 1;
  const limit = params.limit && params.limit > 0 ? params.limit : 20;
  const from = (page - 1) * limit;
  const to = page * limit - 1;

  let query = supabase
    .from("kebeles")
    .select("id, woreda_id, code, name, is_active", { count: "exact" })
    .order("name", { ascending: true });
  if (woredaId) query = query.eq("woreda_id", woredaId);
  if (params.q) query = query.ilike("name", `%${params.q}%`);

  const { data, count, error } = await query.range(from, to);
  if (error) throw new ApiError(error.message, 500);
  return { data: (data as Kebele[]) || [], total: count || 0, page, limit };
}
