"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addFeedbackMessage,
  changeFeedbackStatus,
  deleteFeedback,
  escalateFeedback,
  getFeedback,
  getFeedbackStats,
  listFeedback,
  resolveFeedback,
  updateFeedbackNotes,
  uploadFeedbackAttachment,
} from "@/services/feedback.service";
import type {
  FeedbackResolve,
  FeedbackStatsParams,
  FeedbackStatus,
  ListFeedbackParams,
} from "@/types/models";
import { queryKeys } from "./query-keys";

export function useFeedbackList(params: ListFeedbackParams = {}) {
  return useQuery({
    queryKey: queryKeys.feedback.list(params),
    queryFn: () => listFeedback(params),
  });
}

export function useFeedbackStats(params: FeedbackStatsParams = {}) {
  return useQuery({
    queryKey: queryKeys.feedback.stats(params),
    queryFn: () => getFeedbackStats(params),
  });
}

export function useFeedback(id: string) {
  return useQuery({
    queryKey: queryKeys.feedback.detail(id),
    queryFn: () => getFeedback(id),
    enabled: !!id,
  });
}

/** Invalidates every feedback query so list, stats, and detail refresh together. */
function useInvalidateFeedback() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: queryKeys.feedback.all });
}

export function useResolveFeedback() {
  const invalidate = useInvalidateFeedback();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: FeedbackResolve }) =>
      resolveFeedback(id, payload),
    onSuccess: invalidate,
  });
}

export function useChangeFeedbackStatus() {
  const invalidate = useInvalidateFeedback();
  return useMutation({
    mutationFn: ({ id, status, note }: { id: string; status: FeedbackStatus; note?: string }) =>
      changeFeedbackStatus(id, { status, note }),
    onSuccess: invalidate,
  });
}

export function useUpdateFeedbackNotes() {
  const invalidate = useInvalidateFeedback();
  return useMutation({
    mutationFn: ({ id, notes }: { id: string; notes: string | null }) =>
      updateFeedbackNotes(id, notes),
    onSuccess: invalidate,
  });
}

export function useEscalateFeedback() {
  const invalidate = useInvalidateFeedback();
  return useMutation({
    mutationFn: ({ id, note }: { id: string; note?: string }) => escalateFeedback(id, note),
    onSuccess: invalidate,
  });
}

export function useAddFeedbackMessage() {
  const invalidate = useInvalidateFeedback();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: string }) => addFeedbackMessage(id, body),
    onSuccess: invalidate,
  });
}

export function useUploadFeedbackAttachment() {
  const invalidate = useInvalidateFeedback();
  return useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) =>
      uploadFeedbackAttachment(id, file),
    onSuccess: invalidate,
  });
}

export function useDeleteFeedback() {
  const invalidate = useInvalidateFeedback();
  return useMutation({
    mutationFn: (id: string) => deleteFeedback(id),
    onSuccess: invalidate,
  });
}
