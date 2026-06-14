"use client";

import { useQuery } from "@tanstack/react-query";
import {
  listKebeles,
  listRegions,
  listWoredas,
  listZones,
} from "@/services/locations.service";
import { queryKeys } from "./query-keys";

export function useRegions() {
  return useQuery({
    queryKey: queryKeys.locations.regions,
    queryFn: listRegions,
    staleTime: 1000 * 60 * 30, // location data rarely changes
  });
}

export function useZones(params: { regionId?: string; regionCode?: string } = {}) {
  return useQuery({
    queryKey: queryKeys.locations.zones(params),
    queryFn: () => listZones(params),
    enabled: !!params.regionId || !!params.regionCode || Object.keys(params).length === 0,
    staleTime: 1000 * 60 * 30,
  });
}

export function useWoredas(
  params: { zoneId?: string; zoneCode?: string; q?: string; page?: number; limit?: number } = {},
) {
  return useQuery({
    queryKey: queryKeys.locations.woredas(params),
    queryFn: () => listWoredas(params),
    staleTime: 1000 * 60 * 30,
  });
}

export function useKebeles(
  params: { woredaId?: string; woredaCode?: string; q?: string; page?: number; limit?: number } = {},
) {
  return useQuery({
    queryKey: queryKeys.locations.kebeles(params),
    queryFn: () => listKebeles(params),
    staleTime: 1000 * 60 * 30,
  });
}
