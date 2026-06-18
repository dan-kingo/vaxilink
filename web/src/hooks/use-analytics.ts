"use client";

import { useQuery } from "@tanstack/react-query";
import {
  getAreaTree,
  getCoverage,
  getCoverageTrend,
  getDefaulters,
  getHeatmap,
  getOverview,
  getRecentActivity,
  getZeroDose,
} from "@/services/analytics.service";
import type {
  ActivityParams,
  CoverageParams,
  CoverageTrendParams,
  DateRangeParams,
  DefaulterParams,
  HeatmapParams,
  ZeroDoseParams,
} from "@/types/models";
import { queryKeys } from "./query-keys";

export function useOverview(params: DateRangeParams = {}) {
  return useQuery({
    queryKey: queryKeys.analytics.overview,
    queryFn: () => getOverview(params),
  });
}

export function useCoverage(params: CoverageParams = {}) {
  return useQuery({
    queryKey: queryKeys.analytics.coverage(params),
    queryFn: () => getCoverage(params),
  });
}

export function useZeroDose(params: ZeroDoseParams = {}) {
  return useQuery({
    queryKey: queryKeys.analytics.zeroDose(params),
    queryFn: () => getZeroDose(params),
  });
}

export function useDefaulters(params: DefaulterParams = {}) {
  return useQuery({
    queryKey: queryKeys.analytics.defaulters(params),
    queryFn: () => getDefaulters(params),
  });
}

export function useAreaTree() {
  return useQuery({
    queryKey: queryKeys.analytics.areaTree,
    queryFn: getAreaTree,
  });
}

export function useHeatmap(params: HeatmapParams = {}) {
  return useQuery({
    queryKey: queryKeys.analytics.heatmap(params),
    queryFn: () => getHeatmap(params),
  });
}

export function useCoverageTrend(params: CoverageTrendParams = {}) {
  return useQuery({
    queryKey: queryKeys.analytics.coverageTrend(params),
    queryFn: () => getCoverageTrend(params),
  });
}

export function useRecentActivity(params: ActivityParams = {}) {
  return useQuery({
    queryKey: queryKeys.analytics.recentActivity(params),
    queryFn: () => getRecentActivity(params),
  });
}
