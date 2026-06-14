"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createClinic,
  deleteClinic,
  getClinic,
  listClinics,
  updateClinic,
  uploadClinicsCsv,
  type ListClinicsParams,
} from "@/services/clinics.service";
import type { ClinicCreate, ClinicUpdate } from "@/types/models";
import { queryKeys } from "./query-keys";

export function useClinics(params: ListClinicsParams = {}) {
  return useQuery({
    queryKey: queryKeys.clinics.list(params),
    queryFn: () => listClinics(params),
  });
}

export function useClinic(id: string) {
  return useQuery({
    queryKey: queryKeys.clinics.detail(id),
    queryFn: () => getClinic(id),
    enabled: !!id,
  });
}

export function useCreateClinic() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ClinicCreate) => createClinic(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.clinics.all }),
  });
}

export function useUpdateClinic() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ClinicUpdate }) =>
      updateClinic(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.clinics.all }),
  });
}

export function useDeleteClinic() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteClinic(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.clinics.all }),
  });
}

export function useUploadClinicsCsv() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ file, onProgress }: { file: File; onProgress?: (p: number) => void }) =>
      uploadClinicsCsv(file, onProgress),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.clinics.all }),
  });
}
