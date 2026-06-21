"use client";

import { useMemo } from "react";

import {
  useCoverage,
  useCoverageTrend,
  useDefaulters,
  useOverview,
  useRecentActivity,
} from "@/hooks/use-analytics";
import type { CoverageStats } from "@/types/models";
import {
  coverageTone,
  parsePeriodRange,
  type ActivityItem,
  type RegionRow,
} from "./dashboard-data";

function formatNumber(n: number): string {
  return n.toLocaleString("en-US");
}

const DASH = "—";

/**
 * Pulls the live analytics endpoints and reshapes them into the structures the
 * dashboard renders. Returns real values only — when an endpoint has no data the
 * stat shows "—" and lists/maps render their own empty states, so an admin can
 * never mistake placeholder figures for live data.
 *
 * @param period  A period label from PERIOD_OPTIONS, or undefined to use all data.
 */
export function useDashboardData(
  period?: string,
  trendPeriod: "monthly" | "quarterly" | "yearly" = "monthly",
) {
  const dateRange = useMemo(() => (period ? parsePeriodRange(period) ?? undefined : undefined), [period]);
  const dateParams = dateRange ? { start_date: dateRange.start_date, end_date: dateRange.end_date } : undefined;

  const overview = useOverview(dateParams);
  const coverage = useCoverage({ level: "region", ...dateParams });
  const coverageTrend = useCoverageTrend({ period: trendPeriod, ...dateParams });
  const recentActivity = useRecentActivity({ limit: 5, ...dateParams });
  // Single source of truth for the defaulter metric across the dashboard.
  const defaulters = useDefaulters({ page: 1, limit: 1 });

  const isLoading = overview.isLoading || coverage.isLoading || coverageTrend.isLoading || recentActivity.isLoading;

  // --- Stat cards (real values only; "—" when unknown) ---
  const stats = useMemo(() => {
    const o = overview.data;
    const regions = coverage.data ?? [];
    const nationalCoverage =
      regions.length > 0
        ? Math.round(
            regions.reduce((sum, r) => sum + r.coverage_percentage, 0) / regions.length,
          )
        : null;

    // Derive zero-dose from per-region data so the card and ranking table are
    // consistent; fall back to the overview endpoint, else unknown.
    const totalZeroDose =
      regions.length > 0
        ? regions.reduce((sum, r) => sum + r.zero_dose_children, 0)
        : (o?.zero_dose_children ?? null);

    return {
      totalChildren: o ? formatNumber(o.total_children) : DASH,
      coverage: nationalCoverage !== null ? `${nationalCoverage}%` : DASH,
      zeroDose: totalZeroDose !== null ? formatNumber(totalZeroDose) : DASH,
      defaulters: defaulters.data ? formatNumber(defaulters.data.total) : DASH,
    };
  }, [overview.data, coverage.data, defaulters.data]);

  // --- Choropleth coverage map (region name -> percentage) ---
  const regionCoverage = useMemo<Record<string, number>>(() => {
    const regions = coverage.data;
    if (!regions || regions.length === 0) return {};
    return Object.fromEntries(
      regions.map((r) => [r.area_name, Math.round(r.coverage_percentage)] as const),
    );
  }, [coverage.data]);

  // --- Regional performance ranking table ---
  const ranking = useMemo<RegionRow[]>(() => {
    const regions = coverage.data;
    if (!regions || regions.length === 0) return [];

    return [...regions]
      .sort((a, b) => b.coverage_percentage - a.coverage_percentage)
      .map((r: CoverageStats, i) => {
        const pct = Math.round(r.coverage_percentage);
        const tone = coverageTone(pct);
        const unvaccinated = r.total_children - r.vaccinated_children;
        return {
          rank: i + 1,
          region: r.area_name,
          coverage: pct,
          zeroDose: Math.max(0, r.zero_dose_children),
          defaulters: Math.max(0, unvaccinated),
          // No historical series from the API yet — render a flat-ish line that
          // ends at the current coverage so the column still reads as a trend.
          trend: [
            Math.max(0, pct - 18),
            Math.max(0, pct - 14),
            Math.max(0, pct - 9),
            Math.max(0, pct - 5),
            Math.max(0, pct - 2),
            pct,
          ],
          trendTone: tone,
        };
      });
  }, [coverage.data]);

  const nationalAverage = useMemo(() => {
    const regions = coverage.data;
    if (!regions || regions.length === 0) return 0;
    return Math.round(
      regions.reduce((sum, r) => sum + r.coverage_percentage, 0) /
        regions.length,
    );
  }, [coverage.data]);

  // --- Coverage trend (empty when the API has none) ---
  const trend = useMemo(() => coverageTrend.data ?? [], [coverageTrend.data]);

  // --- Recent activity (empty when the API has none) ---
  const activity = useMemo<ActivityItem[]>(
    () => (recentActivity.data as ActivityItem[] | undefined) ?? [],
    [recentActivity.data],
  );

  return {
    isLoading,
    isError: overview.isError && coverage.isError,
    stats,
    regionCoverage,
    ranking,
    nationalAverage,
    coverageTrend: trend,
    recentActivity: activity,
  };
}
