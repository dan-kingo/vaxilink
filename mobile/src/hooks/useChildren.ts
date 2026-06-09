import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import * as childrenApi from "@/api/children"
import { useAuthStore } from "@/store/authStore"
import { useToast } from "@/components/ToastProvider"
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
    mutationFn: (data: childrenApi.ChildCreate) => childrenApi.createChild(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["children"] })
      showToast({ title: t("children.addChildSuccess"), type: "success" })
    },
    onError: (error) => {
      showToast({ title: extractError(error) || t("children.addChildError"), type: "error" })
    },
  })
}
