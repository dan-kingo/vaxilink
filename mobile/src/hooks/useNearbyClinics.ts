import { useQuery } from "@tanstack/react-query";
import * as clinicsApi from "@/api/clinics";
import { useState, useEffect } from "react";

export function useNearbyClinics(
  lat?: number,
  lon?: number,
  radius_km = 10,
  limit = 50,
  services?: string[],
  search?: string,
) {
  return useQuery({
    queryKey: [
      "nearbyClinics",
      lat,
      lon,
      radius_km,
      limit,
      services?.join(","),
      search,
    ],
    queryFn: async () => {
      if (lat === undefined || lon === undefined) return [] as any[];
      const res = await clinicsApi.getNearbyClinics({
        lat,
        lon,
        radius_km,
        limit,
        services: services ?? [],
        search,
      });
      const payload = res.data;
      if (payload && (payload as any).success) {
        return (payload as any).data || [];
      }
      return [] as any[];
    },
    enabled: lat !== undefined && lon !== undefined,
    staleTime: 1000 * 60 * 2,
  });
}
