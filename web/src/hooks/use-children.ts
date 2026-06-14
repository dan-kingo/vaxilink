"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createChild,
  deleteChild,
  getChild,
  listChildren,
  updateChild,
  uploadChildPhoto,
} from "@/services/children.service";
import {
  createVaccineRecord,
  listVaccineRecords,
} from "@/services/child-vaccine-records.service";
import type {
  ChildCreate,
  ChildUpdate,
  ChildVaccineRecordCreate,
  ListChildrenParams,
} from "@/types/models";
import { queryKeys } from "./query-keys";

export function useChildren(params: ListChildrenParams = {}) {
  return useQuery({
    queryKey: queryKeys.children.list(params),
    queryFn: () => listChildren(params),
  });
}

export function useChild(id: string) {
  return useQuery({
    queryKey: queryKeys.children.detail(id),
    queryFn: () => getChild(id),
    enabled: !!id,
  });
}

export function useCreateChild() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ChildCreate) => createChild(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.children.all }),
  });
}

export function useUpdateChild() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ChildUpdate }) =>
      updateChild(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.children.all }),
  });
}

export function useDeleteChild() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteChild(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.children.all }),
  });
}

export function useUploadChildPhoto() {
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
    }) => uploadChildPhoto(id, file, onProgress),
    onSuccess: (_data, vars) =>
      qc.invalidateQueries({ queryKey: queryKeys.children.detail(vars.id) }),
  });
}

// --- Vaccine records (nested under a child) ---

export function useChildVaccineRecords(childId: string) {
  return useQuery({
    queryKey: queryKeys.children.vaccineRecords(childId),
    queryFn: () => listVaccineRecords(childId),
    enabled: !!childId,
  });
}

export function useCreateVaccineRecord() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ childId, payload }: { childId: string; payload: ChildVaccineRecordCreate }) =>
      createVaccineRecord(childId, payload),
    onSuccess: (_data, vars) =>
      qc.invalidateQueries({ queryKey: queryKeys.children.vaccineRecords(vars.childId) }),
  });
}
