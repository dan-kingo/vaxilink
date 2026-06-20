"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addContentAttachment,
  createContent,
  deleteContent,
  deleteContentAttachment,
  getContent,
  getContentStats,
  listContent,
  publishContent,
  transitionWorkflow,
  unpublishContent,
  updateContent,
  uploadContentMedia,
  uploadThumbnail,
} from "@/services/educational-content.service";
import type {
  ContentStatsParams,
  ContentWorkflowStage,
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

export function useContentStats(params: ContentStatsParams = {}) {
  return useQuery({
    queryKey: queryKeys.content.stats(params),
    queryFn: () => getContentStats(params),
  });
}

export function useContent(id: string) {
  return useQuery({
    queryKey: queryKeys.content.detail(id),
    queryFn: () => getContent(id),
    enabled: !!id,
  });
}

function useInvalidateContent() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: queryKeys.content.all });
}

export function useCreateContent() {
  const invalidate = useInvalidateContent();
  return useMutation({
    mutationFn: (payload: EducationalContentCreate) => createContent(payload),
    onSuccess: invalidate,
  });
}

export function useUpdateContent() {
  const invalidate = useInvalidateContent();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: EducationalContentUpdate }) =>
      updateContent(id, payload),
    onSuccess: invalidate,
  });
}

export function useDeleteContent() {
  const invalidate = useInvalidateContent();
  return useMutation({
    mutationFn: (id: string) => deleteContent(id),
    onSuccess: invalidate,
  });
}

export function usePublishContent() {
  const invalidate = useInvalidateContent();
  return useMutation({
    mutationFn: ({ id, publish }: { id: string; publish: boolean }) =>
      publish ? publishContent(id) : unpublishContent(id),
    onSuccess: invalidate,
  });
}

export function useTransitionWorkflow() {
  const invalidate = useInvalidateContent();
  return useMutation({
    mutationFn: ({ id, stage, note }: { id: string; stage: ContentWorkflowStage; note?: string }) =>
      transitionWorkflow(id, stage, note),
    onSuccess: invalidate,
  });
}

export function useUploadThumbnail() {
  const invalidate = useInvalidateContent();
  return useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) => uploadThumbnail(id, file),
    onSuccess: invalidate,
  });
}

export function useAddContentAttachment() {
  const invalidate = useInvalidateContent();
  return useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) => addContentAttachment(id, file),
    onSuccess: invalidate,
  });
}

export function useDeleteContentAttachment() {
  const invalidate = useInvalidateContent();
  return useMutation({
    mutationFn: ({ id, attachmentId }: { id: string; attachmentId: string }) =>
      deleteContentAttachment(id, attachmentId),
    onSuccess: invalidate,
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
