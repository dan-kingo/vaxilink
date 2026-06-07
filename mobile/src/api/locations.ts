import { client } from "./client"
import type { ApiResponse } from "@/types/api"

export type Region = { id: string; code: string; name: string; is_active: boolean }
export type Zone = { id: string; code: string; name: string; region_id: string; is_active: boolean }
export type Woreda = { id: string; code: string; name: string; zone_id: string; is_active: boolean }
export type Kebele = { id: string; code: string; name: string; woreda_id: string; is_active: boolean }

export function getRegions() {
  return client.get<ApiResponse<Region[]>>("/locations/regions")
}

export function getZones(regionId?: string) {
  return client.get<ApiResponse<Zone[]>>("/locations/zones", {
    params: regionId ? { regionId } : undefined,
  })
}

export function getWoredas(zoneId?: string) {
  return client.get<ApiResponse<Woreda[]>>("/locations/woredas", {
    params: zoneId ? { zoneId } : undefined,
  })
}

export function getKebeles(woredaId?: string) {
  return client.get<ApiResponse<Kebele[]>>("/locations/kebeles", {
    params: woredaId ? { woredaId } : undefined,
  })
}
