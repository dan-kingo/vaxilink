import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";

const supabase = getSupabaseClient();

type HeatmapPoint = {
  kebele_id: string;
  kebele_name: string;
  woreda_id: string;
  woreda_name: string;
  total_children: number;
  zero_dose_count: number;
  zero_dose_rate: number;
  vaccinated_count: number;
  latitude: number | null;
  longitude: number | null;
};

export async function getZeroDoseHeatmap(
  regionId?: string | undefined,
  zoneId?: string | undefined,
  woredaId?: string | undefined,
): Promise<HeatmapPoint[]> {
  // Build area filter
  let woredaQuery = supabase.from("woredas").select("id, name, zone_id").eq("is_active", true);
  if (regionId) {
    const { data: zones } = await supabase
      .from("zones")
      .select("id")
      .eq("region_id", regionId)
      .eq("is_active", true);
    const zoneIds = (zones ?? []).map((z: { id: string }) => z.id);
    if (zoneIds.length > 0) {
      woredaQuery = woredaQuery.in("zone_id", zoneIds);
    }
  }
  if (zoneId) {
    woredaQuery = woredaQuery.eq("zone_id", zoneId);
  }
  if (woredaId) {
    woredaQuery = woredaQuery.eq("id", woredaId);
  }

  const { data: woredas, error: woredaError } = await woredaQuery;
  if (woredaError) throw new ApiError(woredaError.message, 500);
  if (!woredas || woredas.length === 0) return [];

  // Get kebeles for each woreda
  const woredaIds = woredas.map((w: { id: string }) => w.id);
  const { data: kebeles } = await supabase
    .from("kebeles")
    .select("id, name, woreda_id")
    .in("woreda_id", woredaIds)
    .eq("is_active", true);

  if (!kebeles || kebeles.length === 0) return [];

  const woredaMap = new Map<string, { name: string }>();
  for (const w of woredas) {
    woredaMap.set(w.id, w);
  }

  const results: HeatmapPoint[] = [];

  for (const kebele of kebeles) {
    const { count: totalChildren } = await supabase
      .from("children")
      .select("*", { count: "exact", head: true })
      .eq("kebele_id", kebele.id)
      .eq("is_active", true);

    if (!totalChildren || totalChildren === 0) continue;

    const { data: children } = await supabase
      .from("children")
      .select("id")
      .eq("kebele_id", kebele.id)
      .eq("is_active", true);

    if (!children || children.length === 0) continue;

    const childIds = children.map((c: { id: string }) => c.id);

    const { data: records } = await supabase
      .from("child_vaccine_records")
      .select("child_id")
      .in("child_id", childIds);

    const vaccinatedSet = new Set<string>();
    if (records) {
      for (const r of records) {
        vaccinatedSet.add(r.child_id);
      }
    }

    const vaccinatedCount = vaccinatedSet.size;
    const zeroDoseCount = totalChildren - vaccinatedCount;
    const zeroDoseRate = Math.round((zeroDoseCount / totalChildren) * 100 * 100) / 100;

    const woreda = woredaMap.get(kebele.woreda_id);

    results.push({
      kebele_id: kebele.id,
      kebele_name: kebele.name,
      woreda_id: kebele.woreda_id,
      woreda_name: woreda?.name ?? "Unknown",
      total_children: totalChildren,
      zero_dose_count: zeroDoseCount,
      zero_dose_rate: zeroDoseRate,
      vaccinated_count: vaccinatedCount,
      latitude: null,
      longitude: null,
    });
  }

  // Sort by zero-dose rate descending
  results.sort((a, b) => b.zero_dose_rate - a.zero_dose_rate);

  return results;
}
