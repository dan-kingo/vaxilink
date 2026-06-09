import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import * as profileApi from "@/api/profiles"
import { useAuthStore } from "@/store/authStore"
import { useToast } from "@/components/ToastProvider"
import type { ApiError } from "@/types/api"

export function useProfileUpdate() {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const setProfile = useAuthStore((s) => s.setProfile)
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { full_name?: string; phone?: string | null; avatar_url?: string }) =>
      profileApi.updateMyProfile(data),
    onSuccess: (response) => {
      if (response.data.success) {
        setProfile(response.data.data)
        queryClient.invalidateQueries({ queryKey: ["profile"] })
        showToast({ title: "Profile updated", type: "success" })
      }
    },
    onError: (error) => {
      const apiErr =
        (error as unknown as ApiError)?.error ||
        (error as { response?: { data?: ApiError } })?.response?.data?.error
      showToast({ title: apiErr || "Failed to update profile", type: "error" })
    },
  })
}

export function useCaregiverProfileUpdate() {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: {
      emergency_contact_name?: string | null
      emergency_contact_phone?: string | null
      preferred_language?: string | null
      notes?: string | null
    }) => profileApi.updateMyCaregiverProfile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile", "caregiver"] })
      showToast({ title: "Caregiver profile updated", type: "success" })
    },
    onError: (error) => {
      const apiErr =
        (error as unknown as ApiError)?.error ||
        (error as { response?: { data?: ApiError } })?.response?.data?.error
      showToast({ title: apiErr || "Failed to update caregiver profile", type: "error" })
    },
  })
}

export function useHewProfileUpdate() {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: {
      employee_code?: string
      supervisor_name?: string | null
      notes?: string | null
    }) => profileApi.updateMyHewProfile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile", "hew"] })
      showToast({ title: "HEW profile updated", type: "success" })
    },
    onError: (error) => {
      const apiErr =
        (error as unknown as ApiError)?.error ||
        (error as { response?: { data?: ApiError } })?.response?.data?.error
      showToast({ title: apiErr || "Failed to update HEW profile", type: "error" })
    },
  })
}
