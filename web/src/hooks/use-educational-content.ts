"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createContent,
  deleteContent,
  getContent,
  listContent,
  publishContent,
  unpublishContent,
  updateContent,
  uploadContentMedia,
} from "@/services/educational-content.service";
import type {
  EducationalContentCreate,
  EducationalContentUpdate,
  ListContentParams,
} from "@/types/models";
import { queryKeys } from "./query-keys";

export function useContentList(params: ListContentParams = {}) {
  return useQuery({
    queryKey: queryKeys.content.list(params),
    queryFn: () => listContent(params),
  });
}

export function useContent(id: string) {
  return useQuery({
    queryKey: queryKeys.content.detail(id),
    queryFn: () => getContent(id),
    enabled: !!id,
  });
}

export function useCreateContent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: EducationalContentCreate) => createContent(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.content.all }),
  });
}

export function useUpdateContent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: EducationalContentUpdate }) =>
      updateContent(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.content.all }),
  });
}

export function useDeleteContent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteContent(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.content.all }),
  });
}

export function usePublishContent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, publish }: { id: string; publish: boolean }) =>
      publish ? publishContent(id) : unpublishContent(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.content.all }),
  });
}

export function useUploadContentMedia() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      file,
      onProgress,
    }: {
      id: string;
      file: File;
      onProgress?: (p: number) => void;
    }) => uploadContentMedia(id, file, onProgress),
    onSuccess: (_data, vars) =>
      qc.invalidateQueries({ queryKey: queryKeys.content.detail(vars.id) }),
  });
}
