"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createHewCaregiverAssignment,
  createHewKebeleAssignment,
  deleteHew,
  endHewKebeleAssignment,
  getHew,
  listHewCaregiverAssignments,
  listHewKebeleAssignments,
  listHews,
  removeHewCaregiverAssignment,
  updateHew,
  type CreateKebeleAssignmentPayload,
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

export function useCreateHewKebeleAssignment(profileId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateKebeleAssignmentPayload) =>
      createHewKebeleAssignment(profileId, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.hews.kebeleAssignments(profileId) });
      qc.invalidateQueries({ queryKey: queryKeys.hews.caregiverAssignments(profileId) });
    },
  });
}

export function useEndHewKebeleAssignment(profileId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (assignmentId: string) => endHewKebeleAssignment(profileId, assignmentId),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: queryKeys.hews.kebeleAssignments(profileId) }),
  });
}

export function useCreateHewCaregiverAssignment(profileId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { caregiver_profile_id: string; notes?: string | null }) =>
      createHewCaregiverAssignment(profileId, payload),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: queryKeys.hews.caregiverAssignments(profileId) }),
  });
}

export function useRemoveHewCaregiverAssignment(profileId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (assignmentId: string) => removeHewCaregiverAssignment(profileId, assignmentId),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: queryKeys.hews.caregiverAssignments(profileId) }),
  });
}
