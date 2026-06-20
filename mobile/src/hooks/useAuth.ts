import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import * as authApi from "@/api/auth"
import { useAuthStore } from "@/store/authStore"
import { useSyncStore } from "@/store/syncStore"
import { useNetworkStore } from "@/store/networkStore"
import { flushQueue } from "@/offline/syncEngine"
import { persistSession, clearSession, persistCredentials, loadCredentials, loadSession, clearCredentials } from "@/services/sessionService"
import { syncCaregiverOnboarding } from "@/services/onboardingService"
import { useToast } from "@/components/ToastProvider"
import type { LoginForm, RegisterForm, ForgotPasswordForm, ResetPasswordForm } from "@/schemas/auth"
import type { ApiError } from "@/types/api"

export function useChangePassword() {
  const { t } = useTranslation()
  const { showToast } = useToast()

  return useMutation({
    mutationFn: (data: { currentPassword: string; newPassword: string }) =>
      authApi.changePassword(data),
    onSuccess: () => {
      showToast({ title: "Password changed successfully", type: "success" })
    },
    onError: (error) => {
      const apiErr =
        (error as unknown as ApiError)?.error ||
        (error as { response?: { data?: ApiError } })?.response?.data?.error
      showToast({ title: apiErr || "Failed to change password", type: "error" })
    },
  })
}

type LoginMutationInput = LoginForm & {
  rememberMe?: boolean
}

function safeT(t: (key: string) => string, key: string, fallback: string): string {
  const val = t(key)
  return val === key ? fallback : val
}

export function useLogin() {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const hydrate = useAuthStore((s) => s.hydrate)

  async function loginOffline(email: string, password: string) {
    const storedCredentials = await loadCredentials()
    if (
      !storedCredentials ||
      storedCredentials.email.toLowerCase() !== email.toLowerCase() ||
      storedCredentials.password !== password
    ) {
      return false
    }

    const storedSession = await loadSession()
    if (!storedSession.profile) {
      return false
    }

    hydrate({
      user: { id: storedSession.profile.id, email: storedCredentials.email },
      profile: storedSession.profile,
      session: {
        accessToken: storedSession.accessToken ?? "",
        refreshToken: storedSession.refreshToken ?? "",
        expiresIn: 0,
        tokenType: "bearer",
      },
    })

    showToast({ title: safeT(t, "status.offlineMode", "Offline mode"), type: "success" })
    return true
  }

  const mutation = useMutation({
    mutationFn: (data: LoginMutationInput) => authApi.login(data.email, data.password),
    onSuccess: async (response, variables) => {
      if (response.data.success) {
        const authData = response.data.data

        if (variables.rememberMe === false) {
          await Promise.all([clearSession(), clearCredentials()])
        } else {
          await Promise.all([
            persistSession(authData.session, authData.profile),
            persistCredentials(variables.email, variables.password),
          ])
        }

        hydrate(authData)
        // Verify onboarding status against the backend before the caregiver
        // gate runs, so returning users who already have a household skip
        // onboarding and only genuinely-new users are sent through it.
        await syncCaregiverOnboarding()
        showToast({ title: safeT(t, "status.loginSuccessful", "Welcome back"), type: "success" })
      }
    },
    onError: async (error, variables) => {
      const apiErr = (error as unknown as ApiError)?.error || (error as { response?: { data?: ApiError } })?.response?.data?.error
      const isNetworkError = !(error as { response?: unknown }).response

      if (variables && isNetworkError) {
        const offlineSuccess = await loginOffline(variables.email, variables.password)
        if (offlineSuccess) {
          return
        }
      }

      const msg = apiErr || safeT(t, "status.loginFailed", "Login failed")
      showToast({ title: msg, type: "error" })
    },
  })

  return {
    ...mutation,
    loginOffline,
  }
}

export function useRegister() {
  const { t } = useTranslation()
  const { showToast } = useToast()

  return useMutation({
    mutationFn: (data: RegisterForm) =>
      authApi.register({
        email: data.email,
        password: data.password,
        fullName: data.fullName,
        role: data.role,
        phone: data.phone,
        regionId: data.regionId,
        zoneId: data.zoneId,
        woredaId: data.woredaId,
        kebeleId: data.kebeleId,
        ...(data.role === "hew" && { employeeCode: data.employeeCode, supervisorName: data.supervisorName }),
      }),
    onSuccess: async (response) => {
      if (response.data.success) {
        const msg = response.data.data.message || safeT(t, "status.registerSuccessful", "Account created")
        showToast({ title: msg, type: "success" })
      } else {
        const msg = response.data.error || "Registration failed"
        console.log("[Register] API returned error:", msg)
        showToast({ title: msg, type: "error" })
      }
    },
    onError: (error) => {
      const axiosError = error as { response?: { data?: ApiError; status?: number } }
      const apiErr = (error as unknown as ApiError)?.error || axiosError?.response?.data?.error
      const details = (error as unknown as ApiError)?.details || axiosError?.response?.data?.details
      const msg = apiErr || safeT(t, "status.registerFailed", "Registration failed")
      console.log("[Register] Request failed:", msg)
      if (details) {
        console.log("[Register] Validation details:", JSON.stringify(details, null, 2))
      }
      if (axiosError?.response?.status) {
        console.log("[Register] HTTP status:", axiosError.response.status)
      }
      console.log("[Register] Full error:", JSON.stringify(axiosError?.response?.data, null, 2))
      showToast({ title: msg, type: "error" })
    },
  })
}

export function useLogout() {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const clear = useAuthStore((s) => s.clear)
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      // Best-effort: push any queued offline changes before signing out so they
      // aren't stranded. The queue persists regardless, but flushing while we
      // still hold a valid session avoids leaving work for the next login.
      const { queue } = useSyncStore.getState()
      const hasPending = queue.some((i) => i.status === "pending" || i.status === "failed")
      if (hasPending && useNetworkStore.getState().isConnected) {
        await flushQueue()
      }
      const { session } = useAuthStore.getState()
      return authApi.logout(session?.refreshToken)
    },
    onSettled: async () => {
      await clearSession()
      clear()
      queryClient.clear()
      showToast({ title: safeT(t, "status.logoutComplete", "Signed out"), type: "success" })
    },
  })
}

export function useForgotPassword() {
  const { t } = useTranslation()
  const { showToast } = useToast()

  return useMutation({
    mutationFn: (data: ForgotPasswordForm) => authApi.forgotPassword(data.email),
    onSuccess: (response) => {
      if (response.data.success) {
        showToast({ title: safeT(t, "status.resetEmailSent", "Check your email"), type: "success" })
      } else {
        showToast({ title: response.data.error || "Request failed", type: "error" })
      }
    },
    onError: (error) => {
      const apiErr = (error as unknown as ApiError)?.error || (error as { response?: { data?: ApiError } })?.response?.data?.error
      const msg = apiErr || safeT(t, "status.requestFailed", "Something went wrong")
      showToast({ title: msg, type: "error" })
    },
  })
}

export function useResetPassword() {
  const { t } = useTranslation()
  const { showToast } = useToast()

  return useMutation({
    mutationFn: (data: ResetPasswordForm) =>
      authApi.resetPassword({
        accessToken: data.accessToken,
        newPassword: data.newPassword,
      }),
    onSuccess: (response) => {
      if (response.data.success) {
        showToast({ title: safeT(t, "status.passwordReset", "Password updated"), type: "success" })
      } else {
        showToast({ title: response.data.error || "Password reset failed", type: "error" })
      }
    },
    onError: (error) => {
      const apiErr = (error as unknown as ApiError)?.error || (error as { response?: { data?: ApiError } })?.response?.data?.error
      const msg = apiErr || safeT(t, "status.requestFailed", "Something went wrong")
      showToast({ title: msg, type: "error" })
    },
  })
}
