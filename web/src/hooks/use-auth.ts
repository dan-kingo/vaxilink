"use client";

import { useMutation } from "@tanstack/react-query";
import {
  adminCreateUser,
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
import { setAuthCookie, clearAuthCookie } from "@/lib/auth-cookie";
import { toast } from "sonner";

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
      // Sync the presence cookie used by middleware.ts for server-side route
      // protection. Only admins should pass the gate.
      if (data.profile.role === "admin") {
        setAuthCookie(data.profile.role);
      } else {
        clearAuthCookie();
      }
    },
  });
}

export function useRegister() {
  return useMutation({
    mutationFn: (payload: RegisterPayload) => register(payload),
  });
}

/** Admin-only: provision a caregiver/HEW/admin account. */
export function useAdminCreateUser() {
  return useMutation({
    mutationFn: (payload: RegisterPayload) => adminCreateUser(payload),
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
      toast.success("Signed out");
      clear();
      clearAuthCookie();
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
