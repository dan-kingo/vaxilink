import { create } from "zustand"
import type { Region, Zone, Woreda, Kebele } from "@/types/location"

type LocationState = {
  regions: Region[]
  zonesByRegion: Record<string, Zone[]>
  woredasByZone: Record<string, Woreda[]>
  kebelesByWoreda: Record<string, Kebele[]>
}

type LocationActions = {
  setRegions: (regions: Region[]) => void
  setZones: (regionId: string, zones: Zone[]) => void
  setWoredas: (zoneId: string, woredas: Woreda[]) => void
  setKebeles: (woredaId: string, kebeles: Kebele[]) => void
  getZones: (regionId: string) => Zone[]
  getWoredas: (zoneId: string) => Woreda[]
  getKebeles: (woredaId: string) => Kebele[]
}

export const useLocationStore = create<LocationState & LocationActions>((set, get) => ({
  regions: [],
  zonesByRegion: {},
  woredasByZone: {},
  kebelesByWoreda: {},

  setRegions: (regions) => set({ regions }),

  setZones: (regionId, zones) =>
    set((state) => ({
      zonesByRegion: { ...state.zonesByRegion, [regionId]: zones },
    })),

  setWoredas: (zoneId, woredas) =>
    set((state) => ({
      woredasByZone: { ...state.woredasByZone, [zoneId]: woredas },
    })),

  setKebeles: (woredaId, kebeles) =>
    set((state) => ({
      kebelesByWoreda: { ...state.kebelesByWoreda, [woredaId]: kebeles },
    })),

  getZones: (regionId) => get().zonesByRegion[regionId] ?? [],
  getWoredas: (zoneId) => get().woredasByZone[zoneId] ?? [],
  getKebeles: (woredaId) => get().kebelesByWoreda[woredaId] ?? [],
}))
