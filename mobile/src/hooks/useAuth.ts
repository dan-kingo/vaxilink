import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import * as authApi from "@/api/auth"
import { useAuthStore } from "@/store/authStore"
import { persistSession, clearSession } from "@/services/sessionService"
import { useToast } from "@/components/ToastProvider"
import type { LoginForm, RegisterForm, ForgotPasswordForm, ResetPasswordForm } from "@/schemas/auth"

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

  return useMutation({
    mutationFn: (data: LoginMutationInput) => authApi.login(data.email, data.password),
    onSuccess: async (response, variables) => {
      if (response.data.success) {
        const authData = response.data.data
        if (variables.rememberMe === false) {
          await clearSession()
        } else {
          await persistSession(authData.session, authData.profile)
        }

        hydrate(authData)
        showToast({ title: safeT(t, "status.loginSuccessful", "Welcome back"), type: "success" })
      }
    },
    onError: () => {
      showToast({ title: safeT(t, "status.loginFailed", "Login failed"), type: "error" })
    },
  })
}

export function useRegister() {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const hydrate = useAuthStore((s) => s.hydrate)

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
        employeeCode: data.employeeCode,
      }),
    onSuccess: async (response) => {
      if (response.data.success) {
        const authData = response.data.data
        await persistSession(authData.session, authData.profile)
        hydrate(authData)
        showToast({ title: safeT(t, "status.registerSuccessful", "Account created"), type: "success" })
      }
    },
    onError: () => {
      showToast({ title: safeT(t, "status.registerFailed", "Registration failed"), type: "error" })
    },
  })
}

export function useLogout() {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const clear = useAuthStore((s) => s.clear)
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => {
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
  return useMutation({
    mutationFn: (data: ForgotPasswordForm) => authApi.forgotPassword(data.email),
  })
}

export function useResetPassword() {
  return useMutation({
    mutationFn: (data: ResetPasswordForm) =>
      authApi.resetPassword({
        accessToken: data.accessToken,
        newPassword: data.newPassword,
      }),
  })
}
