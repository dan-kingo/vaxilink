"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createVaccine,
  deleteVaccine,
  getVaccine,
  listVaccines,
  updateVaccine,
} from "@/services/vaccines.service";
import type { VaccineCreate, VaccineUpdate } from "@/types/models";
import { queryKeys } from "./query-keys";

export function useVaccines() {
  return useQuery({ queryKey: queryKeys.vaccines.list, queryFn: listVaccines });
}

export function useVaccine(id: string) {
  return useQuery({
    queryKey: queryKeys.vaccines.detail(id),
    queryFn: () => getVaccine(id),
    enabled: !!id,
  });
}

export function useCreateVaccine() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: VaccineCreate) => createVaccine(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.vaccines.all }),
  });
}

export function useUpdateVaccine() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: VaccineUpdate }) =>
      updateVaccine(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.vaccines.all }),
  });
}

export function useDeleteVaccine() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteVaccine(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.vaccines.all }),
  });
}
