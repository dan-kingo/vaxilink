"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  adminUpdateProfile,
  deactivateProfile,
  getMe,
  getProfile,
  listProfiles,
  updateMe,
  uploadAvatar,
} from "@/services/profiles.service";
import type { ListProfilesParams, ProfileUpdate } from "@/types/models";
import { queryKeys } from "./query-keys";

export function useMe() {
  return useQuery({ queryKey: queryKeys.profiles.me, queryFn: getMe });
}

export function useProfiles(params: ListProfilesParams = {}) {
  return useQuery({
    queryKey: queryKeys.profiles.list(params),
    queryFn: () => listProfiles(params),
  });
}

export function useProfile(id: string) {
  return useQuery({
    queryKey: queryKeys.profiles.detail(id),
    queryFn: () => getProfile(id),
    enabled: !!id,
  });
}

export function useUpdateMe() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ProfileUpdate) => updateMe(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.profiles.me }),
  });
}

export function useUploadAvatar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ file, onProgress }: { file: File; onProgress?: (p: number) => void }) =>
      uploadAvatar(file, onProgress),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.profiles.me }),
  });
}

export function useAdminUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ProfileUpdate }) =>
      adminUpdateProfile(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.profiles.all }),
  });
}

export function useDeactivateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deactivateProfile(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.profiles.all }),
  });
}
