"use client";

import { useMemo } from "react";

import { useCoverage, useCoverageTrend, useOverview, useZeroDose } from "@/hooks/use-analytics";
import type { CoverageTrendPoint, ZeroDoseChild } from "@/types/models";

export type TrendPeriod = "monthly" | "quarterly" | "yearly";

export type RiskLevel = "High" | "Medium" | "Low";

export type ZeroDoseFilters = {
  regionId?: string;
  zoneId?: string;
  woredaId?: string;
  startDate?: string;
  endDate?: string;
  riskLevel?: RiskLevel;
  trendPeriod?: TrendPeriod;
};

/**
 * The `/analytics/zero-dose` endpoint returns one row per child and carries no
 * risk-level field, so risk is a derived heuristic based on how many zero-dose
 * children share a kebele. These thresholds are intentionally simple — adjust
 * them here if the programme defines official risk bands.
 */
const RISK_HIGH = 30;
const RISK_MEDIUM = 10;

function riskFromCount(count: number): RiskLevel {
  if (count >= RISK_HIGH) return "High";
  if (count >= RISK_MEDIUM) return "Medium";
  return "Low";
}

export const RISK_TONE: Record<RiskLevel, { text: string; bg: string }> = {
  High: { text: "text-destructive", bg: "bg-destructive/10" },
  Medium: { text: "text-warning", bg: "bg-warning/10" },
  Low: { text: "text-success", bg: "bg-success/10" },
};

export type ZeroDoseLocation = {
  id: string;
  region: string;
  woreda: string;
  kebele: string;
  count: number;
  risk: RiskLevel;
};

export type RegionalZeroDose = {
  name: string;
  /** Zero-dose children as a percentage of the region's active children. */
  percentage: number;
  count: number;
};

export type ZeroDoseStats = {
  totalZeroDose: number;
  affectedLocations: number;
  nationalCoverage: number;
  criticalAreas: number;
};

/** How many zero-dose children to pull for the per-location aggregation. */
const AGGREGATION_LIMIT = 100;

/**
 * Reshapes the existing analytics endpoints into the structures the Zero-Dose
 * Management page renders. No bespoke zero-dose endpoints exist, so:
 *  - the per-location table is aggregated client-side from `/analytics/zero-dose`
 *    (grouped by kebele; risk derived from the count);
 *  - the regional comparison + national coverage come from `/analytics/coverage`;
 *  - the trend reuses the national coverage trend.
 */
export function useZeroDoseData(filters: ZeroDoseFilters) {
  const dateParams = useMemo(
    () => ({
      ...(filters.startDate ? { start_date: filters.startDate } : {}),
      ...(filters.endDate ? { end_date: filters.endDate } : {}),
    }),
    [filters.startDate, filters.endDate],
  );

  const areaParams = useMemo(
    () => ({
      ...(filters.regionId ? { region_id: filters.regionId } : {}),
      ...(filters.zoneId ? { zone_id: filters.zoneId } : {}),
      ...(filters.woredaId ? { woreda_id: filters.woredaId } : {}),
    }),
    [filters.regionId, filters.zoneId, filters.woredaId],
  );

  const overviewQuery = useOverview(dateParams);
  const regionQuery = useCoverage({ level: "region", ...dateParams });
  const zeroDoseQuery = useZeroDose({ page: 1, limit: AGGREGATION_LIMIT, ...areaParams, ...dateParams });
  const trendQuery = useCoverageTrend({
    period: filters.trendPeriod ?? "monthly",
    ...dateParams,
    ...areaParams,
  });

  // --- Per-location aggregation (grouped by kebele) ---
  const allLocations = useMemo<ZeroDoseLocation[]>(() => {
    const children = zeroDoseQuery.data?.data ?? [];
    const groups = new Map<string, ZeroDoseLocation>();
    for (const c of children as ZeroDoseChild[]) {
      const region = c.region_name ?? "—";
      const woreda = c.woreda_name ?? "—";
      const kebele = c.kebele_name ?? "—";
      const id = `${region}|${woreda}|${kebele}`;
      const existing = groups.get(id);
      if (existing) {
        existing.count += 1;
        existing.risk = riskFromCount(existing.count);
      } else {
        groups.set(id, { id, region, woreda, kebele, count: 1, risk: riskFromCount(1) });
      }
    }
    return [...groups.values()].sort((a, b) => b.count - a.count);
  }, [zeroDoseQuery.data?.data]);

  const locations = useMemo<ZeroDoseLocation[]>(
    () => (filters.riskLevel ? allLocations.filter((l) => l.risk === filters.riskLevel) : allLocations),
    [allLocations, filters.riskLevel],
  );

  // --- Regional zero-dose comparison (share of children that are zero-dose) ---
  const regionalComparison = useMemo<RegionalZeroDose[]>(() => {
    const regions = regionQuery.data ?? [];
    return regions
      .map((r) => ({
        name: r.area_name,
        count: Math.max(0, r.zero_dose_children),
        percentage:
          r.total_children > 0
            ? Math.round((r.zero_dose_children / r.total_children) * 100 * 10) / 10
            : 0,
      }))
      .sort((a, b) => b.percentage - a.percentage)
      .slice(0, 8);
  }, [regionQuery.data]);

  // --- Stat cards ---
  const stats = useMemo<ZeroDoseStats>(() => {
    const regions = regionQuery.data ?? [];
    const regionTotalZero = regions.reduce((s, r) => s + Math.max(0, r.zero_dose_children), 0);
    const totalZeroDose = overviewQuery.data?.zero_dose_children ?? regionTotalZero;

    const nationalCoverage =
      regions.length > 0
        ? Math.round(regions.reduce((s, r) => s + r.coverage_percentage, 0) / regions.length)
        : 0;

    const criticalAreas = allLocations.filter((l) => l.risk === "High").length;

    return {
      totalZeroDose,
      affectedLocations: allLocations.length,
      nationalCoverage,
      criticalAreas,
    };
  }, [overviewQuery.data, regionQuery.data, allLocations]);

  const trend = useMemo<CoverageTrendPoint[]>(() => trendQuery.data ?? [], [trendQuery.data]);

  return {
    stats,
    locations,
    /** Total distinct high-risk kebeles, for the "Recommended Actions" copy. */
    highRiskCount: stats.criticalAreas,
    regionalComparison,
    trend,
    isStatsLoading: overviewQuery.isLoading || regionQuery.isLoading,
    isLocationsLoading: zeroDoseQuery.isLoading,
    isComparisonLoading: regionQuery.isLoading,
    isTrendLoading: trendQuery.isLoading,
  };
}
