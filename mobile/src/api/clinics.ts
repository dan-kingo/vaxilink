import { client } from "./client";
import type { ApiResponse } from "@/types/api";

export function getNearbyClinics(params: {
  lat: number;
  lon: number;
  radius_km?: number;
  limit?: number;
  services?: string[];
  search?: string;
}) {
  const query: Record<string, string | number> = {
    lat: String(params.lat),
    lon: String(params.lon),
    radius_km: String(params.radius_km ?? 10),
    limit: String(params.limit ?? 10),
  };
  if (params.services && params.services.length > 0) {
    query.services = params.services.join(",");
  }
  if (params.search && params.search.trim().length > 0) {
    query.search = params.search.trim();
  }
  return client.get<ApiResponse<any[]>>("/clinics/nearby", { params: query });
}

export function getClinic(id: string, params?: { lat?: number; lon?: number }) {
  return client.get<ApiResponse<any>>(`/clinics/${id}`, { params });
}

export function listClinics(params: {
  page?: number;
  limit?: number;
  services?: string[];
}) {
  const query: Record<string, string | number> = {
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 10),
  };
  if (params.services && params.services.length > 0)
    query.services = params.services.join(",");
  return client.get<ApiResponse<any>>("/clinics", { params: query });
}
