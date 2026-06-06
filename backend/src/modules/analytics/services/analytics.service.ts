import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import type {
  OverviewStats,
  CoverageStats,
  ZeroDoseChild,
  ZeroDoseParams,
  DefaulterChild,
  DefaulterParams,
} from "../types/analytics.types.js";

const supabase = getSupabaseClient();

// --- Simple in-memory cache with TTL ---

const cache = new Map<string, { data: unknown; expiresAt: number }>();

const CACHE_TTL_MS = 60_000; // 1 minute

function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.data as T;
}

function setCache<T>(key: string, data: T): void {
  cache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
}

function buildCacheKey(prefix: string, params?: Record<string, unknown>): string {
  if (!params) return prefix;
  const sorted = Object.entries(params)
    .filter(([_, v]) => v !== undefined && v !== null)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
  return sorted ? `${prefix}:${sorted}` : prefix;
}

// --- Overview ---

export async function getOverview(): Promise<OverviewStats> {
  const cacheKey = buildCacheKey("overview");
  const cached = getCached<OverviewStats>(cacheKey);
  if (cached) return cached;

  const [childrenResult, recordsResult, remindersUpcoming, remindersMissed, hewsResult, caregiversResult] =
    await Promise.all([
      supabase.from("children").select("*", { count: "exact", head: true }),
      supabase.from("child_vaccine_records").select("*", { count: "exact", head: true }),
      supabase.from("reminders").select("*", { count: "exact", head: true }).eq("status", "pending").eq("reminder_type", "upcoming"),
      supabase.from("reminders").select("*", { count: "exact", head: true }).eq("status", "pending").eq("reminder_type", "missed"),
      supabase.from("hew_profiles").select("*", { count: "exact", head: true }),
      supabase.from("caregiver_profiles").select("*", { count: "exact", head: true }),
    ]);

  const activeResult = await supabase
    .from("children")
    .select("*", { count: "exact", head: true })
    .eq("is_active", true);

  const zeroDoseResult = await supabase
    .from("children")
    .select("id", { count: "exact", head: true })
    .eq("is_active", true)
    .not("id", "in", (
      await supabase.from("child_vaccine_records").select("child_id")
    ).data?.map((r: { child_id: string }) => r.child_id) ?? []);

  const stats: OverviewStats = {
    total_children: childrenResult.count ?? 0,
    active_children: activeResult.count ?? 0,
    total_vaccine_records: recordsResult.count ?? 0,
    zero_dose_children: zeroDoseResult.count ?? 0,
    pending_upcoming_reminders: remindersUpcoming.count ?? 0,
    pending_missed_reminders: remindersMissed.count ?? 0,
    total_hews: hewsResult.count ?? 0,
    total_caregivers: caregiversResult.count ?? 0,
  };

  setCache(cacheKey, stats);
  return stats;
}

// --- Coverage by area ---

export async function getCoverage(
  level: string,
  parentId?: string | undefined,
): Promise<CoverageStats[]> {
  const cacheKey = buildCacheKey("coverage", { level, parent_id: parentId });
  const cached = getCached<CoverageStats[]>(cacheKey);
  if (cached) return cached;

  let table: string;
  let idField: string;
  let nameField: string;
  let parentField: string;

  switch (level) {
    case "region":
      table = "regions";
      idField = "id";
      nameField = "name";
      parentField = "";
      break;
    case "zone":
      table = "zones";
      idField = "id";
      nameField = "name";
      parentField = "region_id";
      break;
    case "woreda":
      table = "woredas";
      idField = "id";
      nameField = "name";
      parentField = "zone_id";
      break;
    case "kebele":
      table = "kebeles";
      idField = "id";
      nameField = "name";
      parentField = "woreda_id";
      break;
    default:
      throw new ApiError("Invalid area level", 400);
  }

  let query = supabase.from(table).select(`${idField}, ${nameField}`);
  if (parentId && parentField) {
    query = query.eq(parentField, parentId);
  }
  const { data: areas, error: areasError } = await query;

  if (areasError) throw new ApiError(areasError.message, 500);
  if (!areas || areas.length === 0) return [];

  const areaField = `children.${level}_id`;

  const results: CoverageStats[] = [];

  for (const area of areas) {
    const a = area as unknown as Record<string, unknown>;
    const areaId = a[idField] as string;
    const areaName = a[nameField] as string;

    const { count: totalChildren } = await supabase
      .from("children")
      .select("*", { count: "exact", head: true })
      .eq(areaField, areaId)
      .eq("is_active", true);

    if (!totalChildren || totalChildren === 0) {
      results.push({
        area_id: areaId,
        area_name: areaName,
        area_level: level as CoverageStats["area_level"],
        total_children: 0,
        vaccinated_children: 0,
        coverage_percentage: 0,
        fully_vaccinated: 0,
      });
      continue;
    }

    const { data: children } = await supabase
      .from("children")
      .select("id")
      .eq(areaField, areaId)
      .eq("is_active", true);

    if (!children || children.length === 0) {
      results.push({
        area_id: areaId,
        area_name: areaName,
        area_level: level as CoverageStats["area_level"],
        total_children: 0,
        vaccinated_children: 0,
        coverage_percentage: 0,
        fully_vaccinated: 0,
      });
      continue;
    }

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

    const vaccinatedChildren = vaccinatedSet.size;
    const coveragePercentage = Math.round((vaccinatedChildren / totalChildren) * 100 * 100) / 100;

    const { count: fullyVaccinated } = await supabase
      .from("children")
      .select("*", { count: "exact", head: true })
      .eq(areaField, areaId)
      .eq("is_active", true)
      .not("id", "in", (
        await supabase
          .from("child_vaccine_records")
          .select("child_id")
          .in("child_id", childIds)
      ).data?.map((r: { child_id: string }) => r.child_id) ?? []);

    results.push({
      area_id: areaId,
      area_name: areaName,
      area_level: level as CoverageStats["area_level"],
      total_children: totalChildren,
      vaccinated_children: vaccinatedChildren,
      coverage_percentage: coveragePercentage,
      fully_vaccinated: totalChildren - (fullyVaccinated ?? 0),
    });
  }

  setCache(cacheKey, results);
  return results;
}

// --- Zero-dose children ---

export async function getZeroDoseChildren(
  params: ZeroDoseParams,
): Promise<{ data: ZeroDoseChild[]; total: number; page: number; limit: number }> {
  const page = Math.max(1, params.page);
  const limit = Math.min(100, Math.max(1, params.limit));
  const from = (page - 1) * limit;
  const to = page * limit - 1;

  const { data: vaccinatedIds } = await supabase
    .from("child_vaccine_records")
    .select("child_id");

  const excludeIds = vaccinatedIds?.map((r: { child_id: string }) => r.child_id) ?? [];

  let query = supabase
    .from("children")
    .select(`
      id, first_name, last_name, sex, date_of_birth,
      caregiver_profile_id,
      kebele_id,
      region_id, zone_id, woreda_id
    `, { count: "exact" })
    .eq("is_active", true);

  if (excludeIds.length > 0) {
    query = query.not("id", "in", `(${excludeIds.join(",")})`);
  }

  if (params.region_id) query = query.eq("region_id", params.region_id);
  if (params.zone_id) query = query.eq("zone_id", params.zone_id);
  if (params.woreda_id) query = query.eq("woreda_id", params.woreda_id);
  if (params.kebele_id) query = query.eq("kebele_id", params.kebele_id);

  query = query.order("created_at", { ascending: false }).range(from, to);

  const { data: children, count, error } = await query;

  if (error) throw new ApiError(error.message, 500);
  if (!children || children.length === 0) {
    return { data: [], total: 0, page, limit };
  }

  const caregiverIds = children
    .map((c: { caregiver_profile_id: string | null }) => c.caregiver_profile_id)
    .filter(Boolean) as string[];

  const caregiversMap = new Map<string, { full_name: string; phone: string | null }>();
  if (caregiverIds.length > 0) {
    const { data: caregivers } = await supabase
      .from("profiles")
      .select("id, full_name, phone")
      .in("id", caregiverIds);

    if (caregivers) {
      for (const cg of caregivers) {
        caregiversMap.set(cg.id, cg);
      }
    }
  }

  const kebeleIds = children.map((c: { kebele_id: string }) => c.kebele_id).filter(Boolean);
  const kebeleMap = new Map<string, string>();
  if (kebeleIds.length > 0) {
    const { data: kebeles } = await supabase
      .from("kebeles")
      .select("id, name")
      .in("id", kebeleIds);

    if (kebeles) {
      for (const k of kebeles) {
        kebeleMap.set(k.id, k.name);
      }
    }
  }

  const woredaIds = children.map((c: { woreda_id: string }) => c.woreda_id).filter(Boolean);
  const woredaMap = new Map<string, string>();
  if (woredaIds.length > 0) {
    const { data: woredas } = await supabase
      .from("woredas")
      .select("id, name")
      .in("id", woredaIds);

    if (woredas) {
      for (const w of woredas) {
        woredaMap.set(w.id, w.name);
      }
    }
  }

  const zoneIds = children.map((c: { zone_id: string }) => c.zone_id).filter(Boolean);
  const zoneMap = new Map<string, string>();
  if (zoneIds.length > 0) {
    const { data: zones } = await supabase
      .from("zones")
      .select("id, name")
      .in("id", zoneIds);

    if (zones) {
      for (const z of zones) {
        zoneMap.set(z.id, z.name);
      }
    }
  }

  const regionIds = children.map((c: { region_id: string }) => c.region_id).filter(Boolean);
  const regionMap = new Map<string, string>();
  if (regionIds.length > 0) {
    const { data: regions } = await supabase
      .from("regions")
      .select("id, name")
      .in("id", regionIds);

    if (regions) {
      for (const r of regions) {
        regionMap.set(r.id, r.name);
      }
    }
  }

  const now = new Date();
  const zeroDoseList: ZeroDoseChild[] = children.map((c: Record<string, unknown>) => {
    const dob = new Date(c.date_of_birth as string);
    const ageMonths = Math.floor((now.getTime() - dob.getTime()) / (1000 * 60 * 60 * 24 * 30.44));
    const caregiver = c.caregiver_profile_id ? caregiversMap.get(c.caregiver_profile_id as string) : undefined;

    return {
      id: c.id as string,
      first_name: c.first_name as string,
      last_name: (c.last_name as string) ?? null,
      sex: c.sex as string,
      date_of_birth: c.date_of_birth as string,
      age_months: ageMonths,
      caregiver_name: caregiver?.full_name ?? null,
      caregiver_phone: caregiver?.phone ?? null,
      kebele_name: kebeleMap.get(c.kebele_id as string) ?? null,
      woreda_name: woredaMap.get(c.woreda_id as string) ?? null,
      zone_name: zoneMap.get(c.zone_id as string) ?? null,
      region_name: regionMap.get(c.region_id as string) ?? null,
    };
  });

  return { data: zeroDoseList, total: count ?? 0, page, limit };
}

// --- Defaulters ---

export async function getDefaulters(
  params: DefaulterParams,
): Promise<{ data: DefaulterChild[]; total: number; page: number; limit: number }> {
  const page = Math.max(1, params.page);
  const limit = Math.min(100, Math.max(1, params.limit));
  const from = (page - 1) * limit;
  const to = page * limit - 1;

  const { data: rules } = await supabase
    .from("immunization_schedule_rules")
    .select("vaccine_id, dose_number, recommended_age_days, grace_period_days");

  if (!rules || rules.length === 0) {
    return { data: [], total: 0, page, limit };
  }

  const { data: vaccines } = await supabase
    .from("vaccine_catalog")
    .select("id, name");

  const vaccineMap = new Map<string, string>();
  if (vaccines) {
    for (const v of vaccines) {
      vaccineMap.set(v.id, v.name);
    }
  }

  let childQuery = supabase
    .from("children")
    .select("id, first_name, last_name, date_of_birth, caregiver_profile_id, kebele_id, woreda_id, region_id, zone_id")
    .eq("is_active", true);

  if (params.region_id) childQuery = childQuery.eq("region_id", params.region_id);
  if (params.zone_id) childQuery = childQuery.eq("zone_id", params.zone_id);
  if (params.woreda_id) childQuery = childQuery.eq("woreda_id", params.woreda_id);

  const { data: children, error: childError } = await childQuery;

  if (childError) throw new ApiError(childError.message, 500);
  if (!children || children.length === 0) {
    return { data: [], total: 0, page, limit };
  }

  const childIds = children.map((c: { id: string }) => c.id);

  const { data: records } = await supabase
    .from("child_vaccine_records")
    .select("child_id, vaccine_id, dose_number")
    .in("child_id", childIds);

  const givenMap = new Map<string, Set<string>>();
  if (records) {
    for (const r of records) {
      if (!givenMap.has(r.child_id)) {
        givenMap.set(r.child_id, new Set());
      }
      givenMap.get(r.child_id)!.add(`${r.vaccine_id}:d${r.dose_number}`);
    }
  }

  // Fetch caregiver and area names in batch
  const caregiverIds = children
    .map((c: { caregiver_profile_id: string | null }) => c.caregiver_profile_id)
    .filter(Boolean) as string[];

  const caregiversMap = new Map<string, { full_name: string; phone: string | null }>();
  if (caregiverIds.length > 0) {
    const { data: caregivers } = await supabase
      .from("profiles")
      .select("id, full_name, phone")
      .in("id", caregiverIds);

    if (caregivers) {
      for (const cg of caregivers) {
        caregiversMap.set(cg.id, cg);
      }
    }
  }

  const kebeleIds = children.map((c: { kebele_id: string }) => c.kebele_id).filter(Boolean);
  const kebeleMap = new Map<string, string>();
  if (kebeleIds.length > 0) {
    const { data: kebeles } = await supabase
      .from("kebeles")
      .select("id, name")
      .in("id", kebeleIds);

    if (kebeles) {
      for (const k of kebeles) {
        kebeleMap.set(k.id, k.name);
      }
    }
  }

  const woredaIds = children.map((c: { woreda_id: string }) => c.woreda_id).filter(Boolean);
  const woredaMap = new Map<string, string>();
  if (woredaIds.length > 0) {
    const { data: woredas } = await supabase
      .from("woredas")
      .select("id, name")
      .in("id", woredaIds);

    if (woredas) {
      for (const w of woredas) {
        woredaMap.set(w.id, w.name);
      }
    }
  }

  const now = new Date();
  const allDefaulters: DefaulterChild[] = [];

  for (const child of children) {
    const childId = child.id;
    const childDob = new Date(child.date_of_birth);
    const ageDays = Math.floor((now.getTime() - childDob.getTime()) / (1000 * 60 * 60 * 24));
    const ageMonths = Math.floor(ageDays / 30.44);

    const givenDoses = givenMap.get(childId) ?? new Set();
    const caregiver = child.caregiver_profile_id ? caregiversMap.get(child.caregiver_profile_id) : undefined;

    for (const rule of rules) {
      const doseKey = `${rule.vaccine_id}:d${rule.dose_number}`;
      if (givenDoses.has(doseKey)) continue;

      const graceEnd = rule.recommended_age_days + (rule.grace_period_days ?? 0);
      if (ageDays > graceEnd) {
        allDefaulters.push({
          id: childId,
          first_name: child.first_name,
          last_name: child.last_name ?? null,
          date_of_birth: child.date_of_birth,
          age_months: ageMonths,
          missed_vaccine: vaccineMap.get(rule.vaccine_id) ?? "Unknown",
          missed_dose_number: rule.dose_number,
          days_overdue: ageDays - graceEnd,
          caregiver_name: caregiver?.full_name ?? null,
          caregiver_phone: caregiver?.phone ?? null,
          kebele_name: kebeleMap.get(child.kebele_id) ?? null,
          woreda_name: woredaMap.get(child.woreda_id) ?? null,
        });
      }
    }
  }

  const total = allDefaulters.length;
  const paginated = allDefaulters.slice(from, to + 1);

  return { data: paginated, total, page, limit };
}

// --- Area tree (for dashboard navigation) ---

export async function getAreaTree(): Promise<Record<string, unknown>[]> {
  const cacheKey = buildCacheKey("area_tree");
  const cached = getCached<Record<string, unknown>[]>(cacheKey);
  if (cached) return cached;

  const { data: regions } = await supabase
    .from("regions")
    .select("id, name")
    .eq("is_active", true)
    .order("name");

  if (!regions) return [];

  const result: Record<string, unknown>[] = [];

  for (const region of regions) {
    const { data: zones } = await supabase
      .from("zones")
      .select("id, name")
      .eq("region_id", region.id)
      .eq("is_active", true)
      .order("name");

    const zonesWithWoredas = await Promise.all(
      (zones ?? []).map(async (zone) => {
        const { data: woredas } = await supabase
          .from("woredas")
          .select("id, name")
          .eq("zone_id", zone.id)
          .eq("is_active", true)
          .order("name");

        return {
          id: zone.id,
          name: zone.name,
          woredas: woredas ?? [],
        };
      }),
    );

    result.push({
      id: region.id,
      name: region.name,
      zones: zonesWithWoredas,
    });
  }

  setCache(cacheKey, result);
  return result;
}
