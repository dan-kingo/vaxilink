import { api } from "@/lib/axios";
import type { ApiSuccess, PaginatedData } from "@/types/api";
import type {
  ActivityParams,
  CoverageParams,
  CoverageStats,
  CoverageTrendParams,
  CoverageTrendPoint,
  DateRangeParams,
  DefaulterChild,
  DefaulterParams,
  HeatmapParams,
  HeatmapPoint,
  OverviewStats,
  ZeroDoseChild,
  ZeroDoseParams,
} from "@/types/models";

export async function getOverview(params: DateRangeParams = {}): Promise<OverviewStats> {
  const res = await api.get<ApiSuccess<OverviewStats>>("/analytics/overview", { params });
  return res.data.data;
}

export async function getCoverage(params: CoverageParams = {}): Promise<CoverageStats[]> {
  const res = await api.get<ApiSuccess<CoverageStats[]>>("/analytics/coverage", { params });
  return res.data.data;
}

export async function getZeroDose(
  params: ZeroDoseParams = {},
): Promise<PaginatedData<ZeroDoseChild>> {
  const res = await api.get<ApiSuccess<PaginatedData<ZeroDoseChild>>>("/analytics/zero-dose", {
    params,
  });
  return res.data.data;
}

export async function getDefaulters(
  params: DefaulterParams = {},
): Promise<PaginatedData<DefaulterChild>> {
  const res = await api.get<ApiSuccess<PaginatedData<DefaulterChild>>>("/analytics/defaulters", {
    params,
  });
  return res.data.data;
}

export async function getAreaTree(): Promise<Record<string, unknown>[]> {
  const res = await api.get<ApiSuccess<Record<string, unknown>[]>>("/analytics/area-tree");
  return res.data.data;
}

export async function getHeatmap(params: HeatmapParams = {}): Promise<HeatmapPoint[]> {
  const res = await api.get<ApiSuccess<HeatmapPoint[]>>("/analytics/heatmap", { params });
  return res.data.data;
}

export async function getCoverageTrend(
  params: CoverageTrendParams = {},
): Promise<CoverageTrendPoint[]> {
  const res = await api.get<ApiSuccess<CoverageTrendPoint[]>>("/analytics/coverage-trend", {
    params,
  });
  return res.data.data;
}

export async function getRecentActivity(
  params: ActivityParams = {},
): Promise<{ id: string; title: string; detail: string; time: string; tone: string; icon: string }[]> {
  const res = await api.get<ApiSuccess<{ id: string; title: string; detail: string; time: string; tone: string; icon: string }[]>>("/analytics/recent-activity", { params });
  return res.data.data;
}
