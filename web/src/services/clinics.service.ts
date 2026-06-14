import { api, uploadFile } from "@/lib/axios";
import type { ApiSuccess, MessageResponse, PaginatedData } from "@/types/api";
import type { Clinic, ClinicCreate, ClinicUpdate } from "@/types/models";

export type ListClinicsParams = {
  page?: number;
  limit?: number;
  q?: string;
  region?: string;
  zone?: string;
  woreda?: string;
  is_active?: boolean;
};

export async function listClinics(
  params: ListClinicsParams = {},
): Promise<PaginatedData<Clinic>> {
  const res = await api.get<ApiSuccess<PaginatedData<Clinic>>>("/clinics", { params });
  return res.data.data;
}

export async function getClinic(id: string): Promise<Clinic> {
  const res = await api.get<ApiSuccess<Clinic>>(`/clinics/${id}`);
  return res.data.data;
}

export async function createClinic(payload: ClinicCreate): Promise<Clinic> {
  const res = await api.post<ApiSuccess<Clinic>>("/clinics", payload);
  return res.data.data;
}

export async function updateClinic(id: string, payload: ClinicUpdate): Promise<Clinic> {
  const res = await api.put<ApiSuccess<Clinic>>(`/clinics/${id}`, payload);
  return res.data.data;
}

export async function deleteClinic(id: string): Promise<MessageResponse> {
  const res = await api.delete<ApiSuccess<MessageResponse>>(`/clinics/${id}`);
  return res.data.data;
}

export async function uploadClinicsCsv(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<{ inserted: number; message?: string }> {
  return uploadFile<{ inserted: number; message?: string }>(
    "/clinics/upload-csv",
    file,
    "file",
    onProgress,
  );
}
