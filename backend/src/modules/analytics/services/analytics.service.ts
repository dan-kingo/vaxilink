import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import type {
  ActivityItem,
  CoverageStats,
  CoverageTrendItem,
  DefaulterChild,
  DefaulterParams,
  OverviewStats,
  ZeroDoseChild,
  ZeroDoseParams,
} from "../types/analytics.types.js";
import {
  computeScheduleForChild,
  mandatoryRuleKeys,
  isFullyVaccinated,
  ruleKey,
  type EngineRule,
  type EngineRecord,
} from "../../../shared/services/schedule-engine.js";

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

/**
 * Drops every cached analytics result. Called from write paths (child/record
 * creation, sync) so a freshly registered child or recorded dose is reflected
 * immediately instead of waiting out the TTL on stale coverage/defaulter stats.
 */
export function clearAnalyticsCache(): void {
  cache.clear();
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

export async function getOverview(
  startDate?: string,
  endDate?: string,
  kebeleIds?: string[],
): Promise<OverviewStats> {
  const cacheKey = buildCacheKey("overview", { start_date: startDate, end_date: endDate, kebele_ids: kebeleIds });
  const cached = getCached<OverviewStats>(cacheKey);
  if (cached) return cached;

  let childrenQuery = supabase.from("children").select("*", { count: "exact", head: true });
  if (startDate) childrenQuery = childrenQuery.gte("created_at", startDate);
  if (endDate) childrenQuery = childrenQuery.lte("created_at", endDate);
  if (kebeleIds?.length) childrenQuery = childrenQuery.in("kebele_id", kebeleIds);

  let recordsQuery = supabase.from("child_vaccine_records").select("*", { count: "exact", head: true });
  if (startDate) recordsQuery = recordsQuery.gte("administered_on", startDate);
  if (endDate) recordsQuery = recordsQuery.lte("administered_on", endDate);
  if (kebeleIds?.length) recordsQuery = recordsQuery.in("children!inner(kebele_id)", kebeleIds);

  let remindersUpcomingQuery = supabase.from("reminders").select("*", { count: "exact", head: true }).eq("status", "pending").eq("reminder_type", "upcoming");
  if (startDate) remindersUpcomingQuery = remindersUpcomingQuery.gte("due_date", startDate);
  if (endDate) remindersUpcomingQuery = remindersUpcomingQuery.lte("due_date", endDate);
  if (kebeleIds?.length) remindersUpcomingQuery = remindersUpcomingQuery.in("children!inner(kebele_id)", kebeleIds);

  let remindersMissedQuery = supabase.from("reminders").select("*", { count: "exact", head: true }).eq("status", "pending").eq("reminder_type", "missed");
  if (startDate) remindersMissedQuery = remindersMissedQuery.gte("due_date", startDate);
  if (endDate) remindersMissedQuery = remindersMissedQuery.lte("due_date", endDate);
  if (kebeleIds?.length) remindersMissedQuery = remindersMissedQuery.in("children!inner(kebele_id)", kebeleIds);

  const hewsResult = await supabase.from("hew_profiles").select("*", { count: "exact", head: true });
  const caregiversResult = await supabase.from("caregiver_profiles").select("*", { count: "exact", head: true });

  const [childrenResult, recordsResult, remindersUpcoming, remindersMissed] =
    await Promise.all([
      childrenQuery,
      recordsQuery,
      remindersUpcomingQuery,
      remindersMissedQuery,
    ]);

  let activeQuery = supabase
    .from("children")
    .select("*", { count: "exact", head: true })
    .eq("is_active", true);
  if (startDate) activeQuery = activeQuery.gte("created_at", startDate);
  if (endDate) activeQuery = activeQuery.lte("created_at", endDate);
  if (kebeleIds?.length) activeQuery = activeQuery.in("kebele_id", kebeleIds);

  const activeResult = await activeQuery;

  let zeroDoseVaccinatedQuery = supabase.from("child_vaccine_records").select("child_id");
  if (kebeleIds?.length) zeroDoseVaccinatedQuery = zeroDoseVaccinatedQuery.in("children!inner(kebele_id)", kebeleIds);
  const { data: allRecords } = await zeroDoseVaccinatedQuery;
  const excludeIds = allRecords?.map((r: { child_id: string }) => r.child_id) ?? [];

  let zeroDoseChildrenQuery = supabase
    .from("children")
    .select("id", { count: "exact", head: true })
    .eq("is_active", true);
  if (kebeleIds?.length) zeroDoseChildrenQuery = zeroDoseChildrenQuery.in("kebele_id", kebeleIds);
  if (excludeIds.length > 0) {
    zeroDoseChildrenQuery = zeroDoseChildrenQuery.not("id", "in", `(${excludeIds.join(",")})`);
  }
  if (startDate) zeroDoseChildrenQuery = zeroDoseChildrenQuery.gte("created_at", startDate);
  if (endDate) zeroDoseChildrenQuery = zeroDoseChildrenQuery.lte("created_at", endDate);

  const { count: zeroDoseCount } = await zeroDoseChildrenQuery;

  const stats: OverviewStats = {
    total_children: childrenResult.count ?? 0,
    active_children: activeResult.count ?? 0,
    total_vaccine_records: recordsResult.count ?? 0,
    zero_dose_children: zeroDoseCount ?? 0,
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
  startDate?: string,
  endDate?: string,
  kebeleIds?: string[],
): Promise<CoverageStats[]> {
  const cacheKey = buildCacheKey("coverage", { level, parent_id: parentId, start_date: startDate, end_date: endDate, kebele_ids: kebeleIds });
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

  // When scoping to an HEW's kebeles, restrict the area list to only those
  // areas that contain the HEW's assigned kebeles, so empty/irrelevant areas
  // are omitted from the drill-down.
  if (kebeleIds?.length && level !== "kebele") {
    const { data: childAreas } = await supabase
      .from("children")
      .select(`${level}_id`)
      .in("kebele_id", kebeleIds)
      .eq("is_active", true);
    const scopedIds: string[] = [];
    if (childAreas) {
      for (const c of childAreas) {
        const id = c[`${level}_id` as keyof typeof c] as string | null;
        if (id) scopedIds.push(id);
      }
    }
    const uniqueIds = [...new Set(scopedIds)];
    if (uniqueIds.length > 0) {
      query = query.in(idField, uniqueIds);
    } else {
      setCache(cacheKey, []);
      return [];
    }
  }

  const { data: areas, error: areasError } = await query;

  if (areasError) throw new ApiError(areasError.message, 500);
  if (!areas || areas.length === 0) return [];

  const areaField = `children.${level}_id`;

  // Mandatory dose keys (vaccine:dose) — used to compute true "fully vaccinated"
  // (every mandatory dose given), distinct from "vaccinated" (≥1 dose).
  const { data: scheduleRules } = await supabase
    .from("immunization_schedule_rules")
    .select("vaccine_id, dose_number, is_mandatory");
  const mandatoryKeys = mandatoryRuleKeys(scheduleRules ?? []);

  const results: CoverageStats[] = [];

  for (const area of areas) {
    const a = area as unknown as Record<string, unknown>;
    const areaId = a[idField] as string;
    const areaName = a[nameField] as string;

    let childrenCountQuery = supabase
      .from("children")
      .select("*", { count: "exact", head: true })
      .eq(areaField, areaId)
      .eq("is_active", true);
    if (kebeleIds?.length) childrenCountQuery = childrenCountQuery.in("kebele_id", kebeleIds);

    const { count: totalChildren } = await childrenCountQuery;

    if (!totalChildren || totalChildren === 0) {
      results.push({
        area_id: areaId,
        area_name: areaName,
        area_level: level as CoverageStats["area_level"],
        total_children: 0,
        vaccinated_children: 0,
        coverage_percentage: 0,
        fully_vaccinated: 0,
        zero_dose_children: 0,
      });
      continue;
    }

    let childrenDataQuery = supabase
      .from("children")
      .select("id")
      .eq(areaField, areaId)
      .eq("is_active", true);
    if (kebeleIds?.length) childrenDataQuery = childrenDataQuery.in("kebele_id", kebeleIds);

    const { data: children } = await childrenDataQuery;

    if (!children || children.length === 0) {
      results.push({
        area_id: areaId,
        area_name: areaName,
        area_level: level as CoverageStats["area_level"],
        total_children: 0,
        vaccinated_children: 0,
        coverage_percentage: 0,
        fully_vaccinated: 0,
        zero_dose_children: 0,
      });
      continue;
    }

    const childIds = children.map((c: { id: string }) => c.id);

    // Inner-join children and filter by the area directly instead of passing
    // every child id back through an IN(...) clause — at region/zone level that
    // list can be thousands of UUIDs and overflow the request URL.
    let recordsQuery = supabase
      .from("child_vaccine_records")
      .select("child_id, vaccine_id, dose_number, children!inner(id)")
      .eq(`children.${areaField}`, areaId)
      .eq("children.is_active", true);
    if (kebeleIds?.length) recordsQuery = recordsQuery.in("children.kebele_id", kebeleIds);
    if (startDate) recordsQuery = recordsQuery.gte("administered_on", startDate);
    if (endDate) recordsQuery = recordsQuery.lte("administered_on", endDate);
    const { data: records } = await recordsQuery;

    const vaccinatedSet = new Set<string>();
    const keysByChild = new Map<string, Set<string>>();
    if (records) {
      for (const r of records) {
        vaccinatedSet.add(r.child_id);
        const keys = keysByChild.get(r.child_id) ?? new Set<string>();
        keys.add(ruleKey(r.vaccine_id, r.dose_number));
        keysByChild.set(r.child_id, keys);
      }
    }

    const vaccinatedChildren = vaccinatedSet.size;
    const zeroDoseChildren = totalChildren - vaccinatedChildren;
    const coveragePercentage = Math.round((vaccinatedChildren / totalChildren) * 100 * 100) / 100;

    // True "fully vaccinated": every mandatory dose recorded for the child.
    let fullyVaccinated = 0;
    if (mandatoryKeys.length > 0) {
      for (const childId of vaccinatedSet) {
        if (isFullyVaccinated(mandatoryKeys, keysByChild.get(childId) ?? new Set())) {
          fullyVaccinated++;
        }
      }
    }

    results.push({
      area_id: areaId,
      area_name: areaName,
      area_level: level as CoverageStats["area_level"],
      total_children: totalChildren,
      vaccinated_children: vaccinatedChildren,
      coverage_percentage: coveragePercentage,
      fully_vaccinated: fullyVaccinated,
      zero_dose_children: zeroDoseChildren,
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

  let vaccinatedQuery = supabase
    .from("child_vaccine_records")
    .select("child_id");
  if (params.kebele_ids?.length) vaccinatedQuery = vaccinatedQuery.in("children!inner(kebele_id)", params.kebele_ids);
  const { data: vaccinatedIds } = await vaccinatedQuery;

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
  if (params.kebele_ids?.length) query = query.in("kebele_id", params.kebele_ids);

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
    .select("vaccine_id, dose_number, recommended_age_days, minimum_interval_days, grace_period_days, is_mandatory");

  if (!rules || rules.length === 0) {
    return { data: [], total: 0, page, limit };
  }

  const engineRules: EngineRule[] = rules.map((r) => ({
    vaccine_id: r.vaccine_id,
    dose_number: r.dose_number,
    recommended_age_days: r.recommended_age_days,
    minimum_interval_days: r.minimum_interval_days,
    grace_period_days: r.grace_period_days,
    is_mandatory: r.is_mandatory,
  }));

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
  if (params.kebele_ids?.length) childQuery = childQuery.in("kebele_id", params.kebele_ids);

  const { data: children, error: childError } = await childQuery;

  if (childError) throw new ApiError(childError.message, 500);
  if (!children || children.length === 0) {
    return { data: [], total: 0, page, limit };
  }

  // Pull records via an inner join on the same area filters used for the child
  // list, rather than an IN(...) over every matched child id (unbounded at the
  // region/zone level — the children query above is not paginated).
  let recordsQuery = supabase
    .from("child_vaccine_records")
    .select("child_id, vaccine_id, dose_number, administered_on, children!inner(id)")
    .eq("children.is_active", true);
  if (params.region_id) recordsQuery = recordsQuery.eq("children.region_id", params.region_id);
  if (params.zone_id) recordsQuery = recordsQuery.eq("children.zone_id", params.zone_id);
  if (params.woreda_id) recordsQuery = recordsQuery.eq("children.woreda_id", params.woreda_id);
  if (params.kebele_ids?.length) recordsQuery = recordsQuery.in("children.kebele_id", params.kebele_ids);
  const { data: records } = await recordsQuery;

  const recordsByChild = new Map<string, EngineRecord[]>();
  if (records) {
    for (const r of records) {
      const list = recordsByChild.get(r.child_id) ?? [];
      list.push({ vaccine_id: r.vaccine_id, dose_number: r.dose_number, administered_on: r.administered_on });
      recordsByChild.set(r.child_id, list);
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
  const todayMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const allDefaulters: DefaulterChild[] = [];

  for (const child of children) {
    const childId = child.id;
    const ageDays = Math.floor((now.getTime() - new Date(child.date_of_birth).getTime()) / (1000 * 60 * 60 * 24));
    const ageMonths = Math.floor(ageDays / 30.44);

    const caregiver = child.caregiver_profile_id ? caregiversMap.get(child.caregiver_profile_id) : undefined;

    const doses = computeScheduleForChild({
      dateOfBirth: child.date_of_birth,
      rules: engineRules,
      records: recordsByChild.get(childId) ?? [],
      asOf: now,
    });

    for (const dose of doses) {
      if (!dose.is_overdue) continue;

      const graceEndMs = new Date(`${dose.due_date}T00:00:00.000Z`).getTime() +
        dose.grace_period_days * 24 * 60 * 60 * 1000;
      const daysOverdue = Math.floor((todayMs - graceEndMs) / (24 * 60 * 60 * 1000));

      allDefaulters.push({
        id: childId,
        first_name: child.first_name,
        last_name: child.last_name ?? null,
        date_of_birth: child.date_of_birth,
        age_months: ageMonths,
        missed_vaccine: vaccineMap.get(dose.vaccine_id) ?? "Unknown",
        missed_dose_number: dose.dose_number,
        days_overdue: daysOverdue,
        caregiver_name: caregiver?.full_name ?? null,
        caregiver_phone: caregiver?.phone ?? null,
        kebele_name: kebeleMap.get(child.kebele_id) ?? null,
        woreda_name: woredaMap.get(child.woreda_id) ?? null,
      });
    }
  }

  const total = allDefaulters.length;
  const paginated = allDefaulters.slice(from, to + 1);

  return { data: paginated, total, page, limit };
}

// --- Area tree (for dashboard navigation) ---

export async function getAreaTree(
  kebeleIds?: string[],
): Promise<Record<string, unknown>[]> {
  const cacheKey = buildCacheKey("area_tree", { kebele_ids: kebeleIds });
  const cached = getCached<Record<string, unknown>[]>(cacheKey);
  if (cached) return cached;

  // When scoping to an HEW's kebeles, resolve which regions/zones/woredas
  // contain those kebeles and restrict the tree to only those areas.
  let scopedRegionIds: string[] | undefined;
  let scopedZoneIds: string[] | undefined;
  let scopedWoredaIds: string[] | undefined;

  if (kebeleIds?.length) {
    const { data: children } = await supabase
      .from("children")
      .select("region_id, zone_id, woreda_id")
      .in("kebele_id", kebeleIds)
      .eq("is_active", true);

    if (children) {
      const rSet = new Set<string>();
      const zSet = new Set<string>();
      const wSet = new Set<string>();
      for (const c of children) {
        if (c.region_id) rSet.add(c.region_id);
        if (c.zone_id) zSet.add(c.zone_id);
        if (c.woreda_id) wSet.add(c.woreda_id);
      }
      scopedRegionIds = [...rSet];
      scopedZoneIds = [...zSet];
      scopedWoredaIds = [...wSet];
    }

    if (!scopedRegionIds?.length) {
      setCache(cacheKey, []);
      return [];
    }
  }

  let regionsQuery = supabase
    .from("regions")
    .select("id, name")
    .eq("is_active", true)
    .order("name");
  if (scopedRegionIds?.length) regionsQuery = regionsQuery.in("id", scopedRegionIds);
  const { data: regions } = await regionsQuery;

  if (!regions) return [];

  const result: Record<string, unknown>[] = [];

  for (const region of regions) {
    let zonesQuery = supabase
      .from("zones")
      .select("id, name")
      .eq("region_id", region.id)
      .eq("is_active", true)
      .order("name");
    if (scopedZoneIds?.length) zonesQuery = zonesQuery.in("id", scopedZoneIds);
    const { data: zones } = await zonesQuery;

    const zonesWithWoredas = await Promise.all(
      (zones ?? []).map(async (zone) => {
        let woredasQuery = supabase
          .from("woredas")
          .select("id, name")
          .eq("zone_id", zone.id)
          .eq("is_active", true)
          .order("name");
        if (scopedWoredaIds?.length) woredasQuery = woredasQuery.in("id", scopedWoredaIds);
        const { data: woredas } = await woredasQuery;

        return {
          id: zone.id,
          name: zone.name,
          woredas: woredas ?? [],
        };
      }),
    );

    const filteredZones = zonesWithWoredas.filter((z) => z.woredas.length > 0);
    if (!scopedRegionIds || filteredZones.length > 0) {
      result.push({
        id: region.id,
        name: region.name,
        zones: filteredZones,
      });
    }
  }

  setCache(cacheKey, result);
  return result;
}

// --- Helpers ---

function getTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHr = Math.floor(diffMin / 60);
  const diffDays = Math.floor(diffHr / 24);

  if (diffSec < 60) return "Just now";
  if (diffMin < 60) return `${diffMin} min${diffMin === 1 ? "" : "s"} ago`;
  if (diffHr < 24) return `${diffHr} hour${diffHr === 1 ? "" : "s"} ago`;
  if (diffDays < 30) return `${diffDays} day${diffDays === 1 ? "" : "s"} ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// --- Coverage trend ---

type TrendPeriod = "monthly" | "quarterly" | "yearly";

/** Sortable bucket key for a date at the requested granularity. */
function trendBucketKey(date: Date, period: TrendPeriod): string {
  const year = date.getFullYear();
  if (period === "yearly") return `${year}`;
  if (period === "quarterly") {
    const quarter = Math.floor(date.getMonth() / 3) + 1;
    return `${year}-Q${quarter}`;
  }
  return `${year}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

/** Human label for a bucket key produced by {@link trendBucketKey}. */
function trendBucketLabel(key: string, period: TrendPeriod): string {
  if (period === "yearly") return key;
  if (period === "quarterly") {
    const [year, quarter] = key.split("-Q");
    return `Q${quarter} ${year}`;
  }
  const parts = key.split("-");
  const year = parseInt(parts[0] ?? "0", 10);
  const monthNum = parseInt(parts[1] ?? "1", 10);
  return new Date(year, monthNum - 1).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });
}

export async function getCoverageTrend(
  period: TrendPeriod = "monthly",
  startDate?: string,
  endDate?: string,
  regionId?: string,
  zoneId?: string,
  woredaId?: string,
  kebeleIds?: string[],
): Promise<CoverageTrendItem[]> {
  const cacheKey = buildCacheKey("coverage_trend", {
    period,
    start_date: startDate,
    end_date: endDate,
    region_id: regionId,
    zone_id: zoneId,
    woreda_id: woredaId,
    kebele_ids: kebeleIds,
  });
  const cached = getCached<CoverageTrendItem[]>(cacheKey);
  if (cached) return cached;

  // Determine the denominator (active children), optionally scoped to an area.
  // When scoped, we also restrict the vaccine records to those children.
  const hasArea = Boolean(regionId || zoneId || woredaId || kebeleIds?.length);
  let total: number;
  let childIds: string[] | null = null;

  if (hasArea) {
    let childQuery = supabase.from("children").select("id").eq("is_active", true);
    if (regionId) childQuery = childQuery.eq("region_id", regionId);
    if (zoneId) childQuery = childQuery.eq("zone_id", zoneId);
    if (woredaId) childQuery = childQuery.eq("woreda_id", woredaId);
    if (kebeleIds?.length) childQuery = childQuery.in("kebele_id", kebeleIds);

    const { data: areaChildren, error: areaError } = await childQuery;
    if (areaError) throw new ApiError(areaError.message, 500);

    childIds = (areaChildren ?? []).map((c: { id: string }) => c.id);
    if (childIds.length === 0) return [];
    total = childIds.length;
  } else {
    const { count: totalChildren } = await supabase
      .from("children")
      .select("*", { count: "exact", head: true })
      .eq("is_active", true);
    total = totalChildren ?? 1;
  }

  let trendRecordsQuery = supabase
    .from("child_vaccine_records")
    .select("child_id, administered_on")
    .not("administered_on", "is", null)
    .order("administered_on", { ascending: true });
  if (startDate) trendRecordsQuery = trendRecordsQuery.gte("administered_on", startDate);
  if (endDate) trendRecordsQuery = trendRecordsQuery.lte("administered_on", endDate);
  if (childIds) trendRecordsQuery = trendRecordsQuery.in("child_id", childIds);

  const { data: records, error } = await trendRecordsQuery;

  if (error) throw new ApiError(error.message, 500);
  if (!records || records.length === 0) return [];

  const bucketMap = new Map<string, Set<string>>();

  for (const record of records) {
    const d = new Date(record.administered_on);
    const key = trendBucketKey(d, period);
    if (!bucketMap.has(key)) bucketMap.set(key, new Set());
    bucketMap.get(key)!.add(record.child_id);
  }

  const sortedKeys = [...bucketMap.keys()].sort();
  const cumulativeVaccinated = new Set<string>();
  const result: CoverageTrendItem[] = [];

  for (const key of sortedKeys) {
    for (const childId of bucketMap.get(key)!) {
      cumulativeVaccinated.add(childId);
    }
    const coverage = Math.round((cumulativeVaccinated.size / total) * 100);
    result.push({ month: trendBucketLabel(key, period), coverage });
  }

  setCache(cacheKey, result);
  return result;
}

// --- Recent activity ---

export async function getRecentActivity(
  limit: number = 10,
  startDate?: string,
  endDate?: string,
  kebeleIds?: string[],
): Promise<ActivityItem[]> {
  const cacheKey = buildCacheKey("recent_activity", { limit, start_date: startDate, end_date: endDate, kebele_ids: kebeleIds });
  const cached = getCached<ActivityItem[]>(cacheKey);
  if (cached) return cached;

  const activities: (ActivityItem & { created_at: string })[] = [];

  // New child registrations
  let childrenQuery = supabase
    .from("children")
    .select("id, first_name, last_name, created_at, kebele_id, woreda_id, zone_id, region_id")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (startDate) childrenQuery = childrenQuery.gte("created_at", startDate);
  if (endDate) childrenQuery = childrenQuery.lte("created_at", endDate);
  if (kebeleIds?.length) childrenQuery = childrenQuery.in("kebele_id", kebeleIds);
  const { data: recentChildren } = await childrenQuery;

  if (recentChildren) {
    for (const child of recentChildren) {
      activities.push({
        id: `child-${child.id}`,
        title: `New child registered: ${child.first_name}${child.last_name ? ` ${child.last_name}` : ""}`,
        detail: child.kebele_id ?? child.woreda_id ?? child.zone_id ?? child.region_id ?? "",
        time: getTimeAgo(new Date(child.created_at)),
        tone: "primary",
        icon: "child",
        created_at: child.created_at,
      });
    }
  }

  // Completed home visits (HEW activity)
  let visitsQuery = supabase
    .from("home_visits")
    .select("id, hew_profile_id, child_id, visit_purpose, created_at")
    .eq("status", "completed")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (startDate) visitsQuery = visitsQuery.gte("created_at", startDate);
  if (endDate) visitsQuery = visitsQuery.lte("created_at", endDate);
  const { data: recentVisits } = await visitsQuery;

  if (recentVisits) {
    const hewProfileIds = recentVisits
      .map((v) => v.hew_profile_id)
      .filter(Boolean) as string[];

    const hewMap = new Map<string, string>();
    if (hewProfileIds.length > 0) {
      const { data: hews } = await supabase
        .from("profiles")
        .select("id, full_name")
        .in("id", hewProfileIds);

      if (hews) {
        for (const h of hews) hewMap.set(h.id, h.full_name);
      }
    }

    for (const visit of recentVisits) {
      const hewName = visit.hew_profile_id ? hewMap.get(visit.hew_profile_id) : null;
      activities.push({
        id: `visit-${visit.id}`,
        title: `HEW activity completed`,
        detail: hewName
          ? `${hewName} completed a home visit`
          : "A home visit was completed",
        time: getTimeAgo(new Date(visit.created_at)),
        tone: "success",
        icon: "hew",
        created_at: visit.created_at,
      });
    }
  }

  // Recent notifications (coverage updates, alerts)
  let notificationsQuery = supabase
    .from("notifications")
    .select("id, title, body, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (startDate) notificationsQuery = notificationsQuery.gte("created_at", startDate);
  if (endDate) notificationsQuery = notificationsQuery.lte("created_at", endDate);
  const { data: recentNotifications } = await notificationsQuery;

  if (recentNotifications) {
    for (const notif of recentNotifications) {
      const tone = notif.title.toLowerCase().includes("alert") ? "destructive"
        : notif.title.toLowerCase().includes("coverage") ? "warning"
        : "primary";

      const icon = notif.title.toLowerCase().includes("alert") ? "alert"
        : notif.title.toLowerCase().includes("coverage") ? "coverage"
        : "child";

      activities.push({
        id: `notif-${notif.id}`,
        title: notif.title,
        detail: notif.body ?? "",
        time: getTimeAgo(new Date(notif.created_at)),
        tone,
        icon: icon as ActivityItem["icon"],
        created_at: notif.created_at,
      });
    }
  }

  // Sort by created_at descending, take limit, strip created_at
  activities.sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );

  const result = activities.slice(0, limit).map(({ created_at: _, ...rest }) => rest);
  setCache(cacheKey, result);
  return result;
}
