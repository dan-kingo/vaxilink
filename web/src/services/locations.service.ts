import { api } from "@/lib/axios";
import type { ApiSuccess, PaginatedData } from "@/types/api";
import type { Kebele, Region, Woreda, Zone } from "@/types/models";

export async function listRegions(): Promise<Region[]> {
  const res = await api.get<ApiSuccess<Region[]>>("/locations/regions");
  return res.data.data;
}

export async function listZones(params: { regionId?: string; regionCode?: string } = {}): Promise<
  Zone[]
> {
  const res = await api.get<ApiSuccess<Zone[]>>("/locations/zones", { params });
  return res.data.data;
}

export async function listWoredas(
  params: { zoneId?: string; zoneCode?: string; q?: string; page?: number; limit?: number } = {},
): Promise<PaginatedData<Woreda>> {
  const res = await api.get<ApiSuccess<PaginatedData<Woreda>>>("/locations/woredas", { params });
  return res.data.data;
}

export async function listKebeles(
  params: { woredaId?: string; woredaCode?: string; q?: string; page?: number; limit?: number } = {},
): Promise<PaginatedData<Kebele>> {
  const res = await api.get<ApiSuccess<PaginatedData<Kebele>>>("/locations/kebeles", { params });
  return res.data.data;
}
