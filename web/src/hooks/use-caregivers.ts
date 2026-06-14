"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteCaregiver,
  getCaregiver,
  listCaregivers,
  updateCaregiver,
  type ListCaregiversParams,
} from "@/services/caregivers.service";
import type { CaregiverProfileUpdate } from "@/types/models";
import { queryKeys } from "./query-keys";

export function useCaregivers(params: ListCaregiversParams = {}) {
  return useQuery({
    queryKey: queryKeys.caregivers.list(params),
    queryFn: () => listCaregivers(params),
  });
}

export function useCaregiver(profileId: string) {
  return useQuery({
    queryKey: queryKeys.caregivers.detail(profileId),
    queryFn: () => getCaregiver(profileId),
    enabled: !!profileId,
  });
}

export function useUpdateCaregiver() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ profileId, payload }: { profileId: string; payload: CaregiverProfileUpdate }) =>
      updateCaregiver(profileId, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.caregivers.all }),
  });
}

export function useDeleteCaregiver() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (profileId: string) => deleteCaregiver(profileId),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.caregivers.all }),
  });
}
