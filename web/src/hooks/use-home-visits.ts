"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  completeHomeVisit,
  createHomeVisit,
  deleteHomeVisit,
  getHomeVisit,
  listHomeVisits,
  updateHomeVisit,
  type ListHomeVisitsParams,
} from "@/services/home-visits.service";
import type { HomeVisitCreate, HomeVisitUpdate } from "@/types/models";
import { queryKeys } from "./query-keys";

export function useHomeVisits(params: ListHomeVisitsParams = {}) {
  return useQuery({
    queryKey: queryKeys.homeVisits.list(params),
    queryFn: () => listHomeVisits(params),
  });
}

export function useHomeVisit(id: string) {
  return useQuery({
    queryKey: queryKeys.homeVisits.detail(id),
    queryFn: () => getHomeVisit(id),
    enabled: !!id,
  });
}

export function useCreateHomeVisit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: HomeVisitCreate) => createHomeVisit(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.homeVisits.all }),
  });
}

export function useUpdateHomeVisit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: HomeVisitUpdate }) =>
      updateHomeVisit(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.homeVisits.all }),
  });
}

export function useCompleteHomeVisit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => completeHomeVisit(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.homeVisits.all }),
  });
}

export function useDeleteHomeVisit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteHomeVisit(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.homeVisits.all }),
  });
}
