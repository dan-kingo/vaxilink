import { api } from "@/lib/axios";
import type { ApiSuccess, PaginatedData } from "@/types/api";
import type {
  CoverageParams,
  CoverageStats,
  DefaulterChild,
  DefaulterParams,
  HeatmapParams,
  HeatmapPoint,
  OverviewStats,
  ZeroDoseChild,
  ZeroDoseParams,
} from "@/types/models";

export async function getOverview(): Promise<OverviewStats> {
  const res = await api.get<ApiSuccess<OverviewStats>>("/analytics/overview");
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
