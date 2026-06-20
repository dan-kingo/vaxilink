"use client";

import { useMemo } from "react";

import { useCoverage, useCoverageTrend, useDefaulters } from "@/hooks/use-analytics";
import type { AreaLevel, CoverageStats } from "@/types/models";

export type TrendPeriod = "monthly" | "quarterly" | "yearly";

export type AnalyticsFilters = {
  regionId?: string;
  zoneId?: string;
  woredaId?: string;
  startDate?: string;
  endDate?: string;
  trendPeriod?: TrendPeriod;
};

/** The child area level rendered for a given selection — drives the breakdown table. */
export function childLevelFor(filters: AnalyticsFilters): AreaLevel {
  if (filters.woredaId) return "kebele";
  if (filters.zoneId) return "woreda";
  if (filters.regionId) return "zone";
  return "region";
}

/** Human label for a breakdown level (used in section titles / CSV headers). */
export const LEVEL_LABEL: Record<AreaLevel, string> = {
  region: "Region",
  zone: "Zone",
  woreda: "Woreda",
  kebele: "Kebele",
};

export type CoverageRow = {
  id: string;
  name: string;
  level: AreaLevel;
  totalChildren: number;
  vaccinated: number;
  zeroDose: number;
  coverage: number;
};

export type AnalyticsStats = {
  coverage: number;
  fullyVaccinated: number;
  zeroDose: number;
  defaulters: number;
  totalChildren: number;
};

function toRow(r: CoverageStats): CoverageRow {
  return {
    id: r.area_id,
    name: r.area_name,
    level: r.area_level,
    totalChildren: r.total_children,
    vaccinated: r.vaccinated_children,
    zeroDose: Math.max(0, r.zero_dose_children),
    coverage: Math.round(r.coverage_percentage),
  };
}

/**
 * Pulls the live analytics endpoints and reshapes them for the Coverage
 * Analytics page. The region/zone/woreda filters drive a drill-down on the
 * `/analytics/coverage` endpoint (region → zone → woreda → kebele); the stat
 * cards are aggregated from whichever breakdown level is in view so the cards
 * and the table always agree. Defaulters come from the dedicated endpoint,
 * which is a distinct metric from zero-dose.
 */
export function useCoverageAnalytics(filters: AnalyticsFilters) {
  const dateParams = useMemo(
    () => ({
      ...(filters.startDate ? { start_date: filters.startDate } : {}),
      ...(filters.endDate ? { end_date: filters.endDate } : {}),
    }),
    [filters.startDate, filters.endDate],
  );

  const childLevel = childLevelFor(filters);
  const parentId = filters.woredaId ?? filters.zoneId ?? filters.regionId;

  // Region-level coverage is always needed for the map + top/lowest tables.
  const regionQuery = useCoverage({ level: "region", ...dateParams });
  // The drill-down list shown in the breakdown table + regional comparison.
  const breakdownQuery = useCoverage({
    level: childLevel,
    ...(parentId ? { parent_id: parentId } : {}),
    ...dateParams,
  });
  const trendQuery = useCoverageTrend({
    period: filters.trendPeriod ?? "monthly",
    ...dateParams,
    ...(filters.regionId ? { region_id: filters.regionId } : {}),
    ...(filters.zoneId ? { zone_id: filters.zoneId } : {}),
    ...(filters.woredaId ? { woreda_id: filters.woredaId } : {}),
  });
  // Defaulters is area-filterable but ignores the date range upstream.
  const defaultersQuery = useDefaulters({
    page: 1,
    limit: 1,
    ...(filters.regionId ? { region_id: filters.regionId } : {}),
    ...(filters.zoneId ? { zone_id: filters.zoneId } : {}),
    ...(filters.woredaId ? { woreda_id: filters.woredaId } : {}),
  });

  const regionRows = useMemo<CoverageRow[]>(
    () => (regionQuery.data ?? []).map(toRow),
    [regionQuery.data],
  );

  const breakdown = useMemo<CoverageRow[]>(
    () => (breakdownQuery.data ?? []).map(toRow).sort((a, b) => b.coverage - a.coverage),
    [breakdownQuery.data],
  );

  const stats = useMemo<AnalyticsStats>(() => {
    const totalChildren = breakdown.reduce((s, r) => s + r.totalChildren, 0);
    const fullyVaccinated = breakdown.reduce((s, r) => s + r.vaccinated, 0);
    const zeroDose = breakdown.reduce((s, r) => s + r.zeroDose, 0);
    const coverage = totalChildren > 0 ? Math.round((fullyVaccinated / totalChildren) * 100) : 0;
    return {
      coverage,
      fullyVaccinated,
      zeroDose,
      defaulters: defaultersQuery.data?.total ?? 0,
      totalChildren,
    };
  }, [breakdown, defaultersQuery.data?.total]);

  const regionCoverageMap = useMemo<Record<string, number>>(() => {
    const entries = regionRows.map((r) => [r.name, r.coverage] as const);
    if (entries.length === 0) return {};
    return Object.fromEntries(entries);
  }, [regionRows]);

  const nationalAverage = useMemo(() => {
    if (regionRows.length === 0) return 0;
    return Math.round(regionRows.reduce((s, r) => s + r.coverage, 0) / regionRows.length);
  }, [regionRows]);

  const topRegions = useMemo(() => regionRows.slice(0, 5), [regionRows]);
  const lowestRegions = useMemo(
    () => [...regionRows].sort((a, b) => a.coverage - b.coverage).slice(0, 5),
    [regionRows],
  );

  // Real data only — the trend honours the area + period filters, so an empty
  // result genuinely means "no coverage records for this selection" and the
  // page renders an empty state rather than a misleading static fallback.
  const trend = useMemo(() => trendQuery.data ?? [], [trendQuery.data]);

  return {
    childLevel,
    stats,
    breakdown,
    regionCoverageMap,
    nationalAverage,
    topRegions,
    lowestRegions,
    trend,
    breakdownLoading: breakdownQuery.isLoading,
    isStatsLoading: breakdownQuery.isLoading || defaultersQuery.isLoading,
    isTrendLoading: trendQuery.isLoading,
  };
}
