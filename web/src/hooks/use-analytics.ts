"use client";

import { useQuery } from "@tanstack/react-query";
import {
  getAreaTree,
  getCoverage,
  getDefaulters,
  getHeatmap,
  getOverview,
  getZeroDose,
} from "@/services/analytics.service";
import type {
  CoverageParams,
  DefaulterParams,
  HeatmapParams,
  ZeroDoseParams,
} from "@/types/models";
import { queryKeys } from "./query-keys";

export function useOverview() {
  return useQuery({
    queryKey: queryKeys.analytics.overview,
    queryFn: getOverview,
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
