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
  kebeleIds?: string[],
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

  // Filter to only the HEW's assigned kebeles when scoping
  let activeKebeles = kebeles;
  if (kebeleIds?.length) {
    const kebeleIdSet = new Set<string>(kebeleIds);
    activeKebeles = kebeles.filter((k) => kebeleIdSet.has(k.id));
    if (activeKebeles.length === 0) return [];
  }

  const woredaMap = new Map<string, { name: string }>();
  for (const w of woredas) {
    woredaMap.set(w.id, w);
  }

  // Derive a coordinate for each kebele from the average of its households' GPS
  // positions (kebeles have no coordinates of their own). Kebeles with no
  // geolocated household stay null so the map can skip them gracefully.
  const allKebeleIds = kebeles.map((k: { id: string }) => k.id);
  const centroidMap = new Map<string, { lat: number; lng: number }>();
  const { data: households } = await supabase
    .from("households")
    .select("kebele_id, latitude, longitude")
    .in("kebele_id", allKebeleIds)
    .not("latitude", "is", null)
    .not("longitude", "is", null);

  if (households) {
    const acc = new Map<string, { lat: number; lng: number; n: number }>();
    for (const h of households) {
      const lat = Number(h.latitude);
      const lng = Number(h.longitude);
      if (Number.isNaN(lat) || Number.isNaN(lng)) continue;
      const cur = acc.get(h.kebele_id) ?? { lat: 0, lng: 0, n: 0 };
      cur.lat += lat;
      cur.lng += lng;
      cur.n += 1;
      acc.set(h.kebele_id, cur);
    }
    for (const [kid, v] of acc) {
      centroidMap.set(kid, {
        lat: Math.round((v.lat / v.n) * 1e6) / 1e6,
        lng: Math.round((v.lng / v.n) * 1e6) / 1e6,
      });
    }
  }

  const results: HeatmapPoint[] = [];

  for (const kebele of activeKebeles) {
    const { count: totalChildren } = await supabase
      .from("children")
      .select("*", { count: "exact", head: true })
      .eq("kebele_id", kebele.id)
      .eq("is_active", true);

    if (!totalChildren || totalChildren === 0) continue;

    const { data: records } = await supabase
      .from("child_vaccine_records")
      .select("child_id, children!inner(id)")
      .eq("children.kebele_id", kebele.id)
      .eq("children.is_active", true);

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
    const centroid = centroidMap.get(kebele.id);

    results.push({
      kebele_id: kebele.id,
      kebele_name: kebele.name,
      woreda_id: kebele.woreda_id,
      woreda_name: woreda?.name ?? "Unknown",
      total_children: totalChildren,
      zero_dose_count: zeroDoseCount,
      zero_dose_rate: zeroDoseRate,
      vaccinated_count: vaccinatedCount,
      latitude: centroid?.lat ?? null,
      longitude: centroid?.lng ?? null,
    });
  }

  // Sort by zero-dose rate descending
  results.sort((a, b) => b.zero_dose_rate - a.zero_dose_rate);

  return results;
}
