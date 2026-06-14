"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteHew,
  getHew,
  listHewCaregiverAssignments,
  listHewKebeleAssignments,
  listHews,
  updateHew,
  type ListHewsParams,
} from "@/services/hews.service";
import type { HewProfileUpdate } from "@/types/models";
import { queryKeys } from "./query-keys";

export function useHews(params: ListHewsParams = {}) {
  return useQuery({
    queryKey: queryKeys.hews.list(params),
    queryFn: () => listHews(params),
  });
}

export function useHew(profileId: string) {
  return useQuery({
    queryKey: queryKeys.hews.detail(profileId),
    queryFn: () => getHew(profileId),
    enabled: !!profileId,
  });
}

export function useHewKebeleAssignments(profileId: string) {
  return useQuery({
    queryKey: queryKeys.hews.kebeleAssignments(profileId),
    queryFn: () => listHewKebeleAssignments(profileId),
    enabled: !!profileId,
  });
}

export function useHewCaregiverAssignments(profileId: string) {
  return useQuery({
    queryKey: queryKeys.hews.caregiverAssignments(profileId),
    queryFn: () => listHewCaregiverAssignments(profileId),
    enabled: !!profileId,
  });
}

export function useUpdateHew() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ profileId, payload }: { profileId: string; payload: HewProfileUpdate }) =>
      updateHew(profileId, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.hews.all }),
  });
}

export function useDeleteHew() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (profileId: string) => deleteHew(profileId),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.hews.all }),
  });
}
