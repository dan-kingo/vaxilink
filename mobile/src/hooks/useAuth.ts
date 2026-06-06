import { useMutation, useQueryClient } from "@tanstack/react-query"
import * as authApi from "@/api/auth"
import { useAuthStore } from "@/store/authStore"
import { persistSession, clearSession } from "@/services/sessionService"
import type { LoginForm, RegisterForm, ForgotPasswordForm, ResetPasswordForm } from "@/schemas/auth"

export function useLogin() {
  const hydrate = useAuthStore((s) => s.hydrate)

  return useMutation({
    mutationFn: (data: LoginForm) => authApi.login(data.email, data.password),
    onSuccess: async (response) => {
      if (response.data.success) {
        const authData = response.data.data
        await persistSession(authData.session, authData.profile)
        hydrate(authData)
      }
    },
  })
}

export function useRegister() {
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
      }
    },
  })
}

export function useLogout() {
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
