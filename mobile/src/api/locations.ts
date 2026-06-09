import { client } from "./client"
import type { ApiSuccess } from "@/types/api"
import type { Region, Zone, Woreda, Kebele } from "@/types/location"

export async function getRegions() {
  const res = await client.get<ApiSuccess<Region[]>>("/locations/regions")
  return res.data.data
}

export async function getZones(regionId: string) {
  const res = await client.get<ApiSuccess<Zone[]>>("/locations/zones", {
    params: { regionId },
  })
  return res.data.data
}

export async function getWoredas(zoneId: string, page = 1, limit = 50) {
  const res = await client.get<ApiSuccess<{ data: Woreda[]; total: number; page: number; limit: number }>>(
    "/locations/woredas",
    { params: { zoneId, page, limit } },
  )
  return res.data.data
}

export async function getKebeles(woredaId: string, page = 1, limit = 50) {
  const res = await client.get<ApiSuccess<{ data: Kebele[]; total: number; page: number; limit: number }>>(
    "/locations/kebeles",
    { params: { woredaId, page, limit } },
  )
  return res.data.data
}
