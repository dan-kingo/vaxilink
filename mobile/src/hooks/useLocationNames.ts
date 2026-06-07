import { useQueries } from "@tanstack/react-query"
import { getRegions, getZones, getWoredas, getKebeles } from "@/api/locations"
import { useAuthStore } from "@/store/authStore"
import type { PaginatedData } from "@/types/api"

type LocationNames = {
  regionName: string
  zoneName: string
  woredaName: string
  kebeleName: string
}

export function useLocationNames(): {
  data: LocationNames | null
  isLoading: boolean
} {
  const profile = useAuthStore((s) => s.profile)

  const results = useQueries({
    queries: [
      {
        queryKey: ["regions"],
        queryFn: async () => {
          const res = await getRegions()
          if (res.data.success) return res.data.data
          throw new Error("Failed to load regions")
        },
        enabled: !!profile?.region_id,
      },
      {
        queryKey: ["zones", profile?.region_id],
        queryFn: async () => {
          const res = await getZones(profile!.region_id)
          if (res.data.success) return res.data.data
          throw new Error("Failed to load zones")
        },
        enabled: !!profile?.region_id && !!profile?.zone_id,
      },
      {
        queryKey: ["woredas", profile?.zone_id],
        queryFn: async () => {
          const res = await getWoredas(profile!.zone_id)
          if (res.data.success) {
            const paginated = res.data.data as unknown as PaginatedData<{ id: string; name: string }>
            return paginated.data ?? []
          }
          throw new Error("Failed to load woredas")
        },
        enabled: !!profile?.zone_id && !!profile?.woreda_id,
      },
      {
        queryKey: ["kebeles", profile?.woreda_id],
        queryFn: async () => {
          const res = await getKebeles(profile!.woreda_id)
          if (res.data.success) {
            const paginated = res.data.data as unknown as PaginatedData<{ id: string; name: string }>
            return paginated.data ?? []
          }
          throw new Error("Failed to load kebeles")
        },
        enabled: !!profile?.woreda_id && !!profile?.kebele_id,
      },
    ],
  })

  const [regions, zones, woredas, kebeles] = results
  const isLoading = results.some((r) => r.isLoading)

  const regionName =
    regions.data?.find((r: { id: string }) => r.id === profile?.region_id)?.name ?? null
  const zoneName =
    zones.data?.find((z: { id: string }) => z.id === profile?.zone_id)?.name ?? null
  const woredaName =
    woredas.data?.find((w: { id: string }) => w.id === profile?.woreda_id)?.name ?? null
  const kebeleName =
    kebeles.data?.find((k: { id: string }) => k.id === profile?.kebele_id)?.name ?? null

  const allLoaded = regionName && zoneName && woredaName && kebeleName

  return {
    data: allLoaded
      ? { regionName, zoneName, woredaName, kebeleName }
      : null,
    isLoading,
  }
}
