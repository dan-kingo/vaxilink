"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createFollowUp,
  deleteFollowUp,
  getFollowUp,
  listFollowUps,
  updateFollowUp,
  type ListFollowUpsParams,
} from "@/services/follow-ups.service";
import type { FollowUpCreate, FollowUpUpdate } from "@/types/models";
import { queryKeys } from "./query-keys";

export function useFollowUps(params: ListFollowUpsParams = {}) {
  return useQuery({
    queryKey: queryKeys.followUps.list(params),
    queryFn: () => listFollowUps(params),
  });
}

export function useFollowUp(id: string) {
  return useQuery({
    queryKey: queryKeys.followUps.detail(id),
    queryFn: () => getFollowUp(id),
    enabled: !!id,
  });
}

export function useCreateFollowUp() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: FollowUpCreate) => createFollowUp(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.followUps.all }),
  });
}

export function useUpdateFollowUp() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: FollowUpUpdate }) =>
      updateFollowUp(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.followUps.all }),
  });
}

export function useDeleteFollowUp() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteFollowUp(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.followUps.all }),
  });
}
