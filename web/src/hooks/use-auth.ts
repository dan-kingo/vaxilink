"use client";

import { useMutation } from "@tanstack/react-query";
import {
  changePassword,
  forgotPassword,
  login,
  logout,
  register,
  resetPassword,
  type LoginPayload,
  type RegisterPayload,
} from "@/services/auth.service";
import { useAuthStore } from "@/store/authStore";

/**
 * Admin login — persists the returned session + profile into the auth store.
 * The dashboard is admin-only, so non-admin accounts are rejected client-side.
 */
export function useLogin() {
  const setAuth = useAuthStore((s) => s.setAuth);

  return useMutation({
    mutationFn: (payload: LoginPayload) => login(payload),
    onSuccess: (data) => {
      setAuth(data);
    },
  });
}

export function useRegister() {
  return useMutation({
    mutationFn: (payload: RegisterPayload) => register(payload),
  });
}

export function useLogout() {
  const session = useAuthStore((s) => s.session);
  const clear = useAuthStore((s) => s.clear);

  return useMutation({
    mutationFn: async () => {
      if (session?.refreshToken) {
        await logout(session.refreshToken).catch(() => undefined);
      }
    },
    onSettled: () => {
      clear();
    },
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: ({ email, redirectTo }: { email: string; redirectTo?: string }) =>
      forgotPassword(email, redirectTo),
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: (payload: { accessToken: string; newPassword: string }) =>
      resetPassword(payload),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (payload: { currentPassword: string; newPassword: string }) =>
      changePassword(payload),
  });
}
