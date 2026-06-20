import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import * as childrenApi from "@/api/children"
import { useAuthStore } from "@/store/authStore"
import { useToast } from "@/components/ToastProvider"
import { offlineWrite } from "@/offline/mutations"
import { generateId } from "@/store/syncStore"
import type { ApiError } from "@/types/api"

function extractError(error: unknown): string {
  const apiErr =
    (error as unknown as ApiError)?.error ||
    (error as { response?: { data?: ApiError } })?.response?.data?.error
  return apiErr || "An unexpected error occurred"
}

export function useChildren() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  return useQuery({
    queryKey: ["children"],
    queryFn: async () => {
      const response = await childrenApi.getMyChildren()
      return response.data.data
    },
    staleTime: 2 * 60 * 1000,
    enabled: isAuthenticated,
  })
}

export function useChild(id: string | undefined) {
  return useQuery({
    queryKey: ["child", id],
    queryFn: async () => {
      if (!id) throw new Error("Child ID is required")
      const response = await childrenApi.getChild(id)
      return response.data.data
    },
    enabled: !!id,
  })
}

export function useCreateChild() {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: childrenApi.ChildCreate) => {
      const localId = generateId()
      return offlineWrite<childrenApi.Child>({
        entity: "children",
        action: "create",
        localId,
        payload: { ...data, registration_source: "mobile" },
        request: async () => (await childrenApi.createChild(data)).data.data,
        optimistic: () => ({
          id: localId,
          caregiver_profile_id: data.caregiver_profile_id ?? null,
          household_id: data.household_id ?? null,
          first_name: data.first_name,
          last_name: data.last_name ?? null,
          sex: data.sex,
          date_of_birth: data.date_of_birth,
          photo_url: data.photo_url ?? null,
          is_active: true,
        }),
      })
    },
    onSuccess: (child) => {
      // Offline path returns a local_-prefixed id: insert it optimistically so
      // the child shows in the list until the queue flushes and reconciles.
      if (typeof child?.id === "string" && child.id.startsWith("local_")) {
        queryClient.setQueryData<childrenApi.Child[]>(["children"], (prev) =>
          prev ? [child, ...prev] : [child],
        )
        showToast({ title: t("children.addChildQueued"), type: "success" })
      } else {
        queryClient.invalidateQueries({ queryKey: ["children"] })
        showToast({ title: t("children.addChildSuccess"), type: "success" })
      }
    },
    onError: (error) => {
      showToast({ title: extractError(error) || t("children.addChildError"), type: "error" })
    },
  })
}
