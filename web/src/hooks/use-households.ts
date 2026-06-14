"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createHousehold,
  deleteHousehold,
  getHousehold,
  listHouseholds,
  updateHousehold,
  type ListHouseholdsParams,
} from "@/services/households.service";
import type { HouseholdCreate, HouseholdUpdate } from "@/types/models";
import { queryKeys } from "./query-keys";

export function useHouseholds(params: ListHouseholdsParams = {}) {
  return useQuery({
    queryKey: queryKeys.households.list(params),
    queryFn: () => listHouseholds(params),
  });
}

export function useHousehold(id: string) {
  return useQuery({
    queryKey: queryKeys.households.detail(id),
    queryFn: () => getHousehold(id),
    enabled: !!id,
  });
}

export function useCreateHousehold() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: HouseholdCreate) => createHousehold(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.households.all }),
  });
}

export function useUpdateHousehold() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: HouseholdUpdate }) =>
      updateHousehold(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.households.all }),
  });
}

export function useDeleteHousehold() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteHousehold(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.households.all }),
  });
}
