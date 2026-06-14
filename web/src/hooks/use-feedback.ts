"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteFeedback,
  getFeedback,
  listFeedback,
  resolveFeedback,
} from "@/services/feedback.service";
import type { FeedbackResolve, ListFeedbackParams } from "@/types/models";
import { queryKeys } from "./query-keys";

export function useFeedbackList(params: ListFeedbackParams = {}) {
  return useQuery({
    queryKey: queryKeys.feedback.list(params),
    queryFn: () => listFeedback(params),
  });
}

export function useFeedback(id: string) {
  return useQuery({
    queryKey: queryKeys.feedback.detail(id),
    queryFn: () => getFeedback(id),
    enabled: !!id,
  });
}

export function useResolveFeedback() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: FeedbackResolve }) =>
      resolveFeedback(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.feedback.all }),
  });
}

export function useDeleteFeedback() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteFeedback(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.feedback.all }),
  });
}
