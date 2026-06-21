import { api } from "@/lib/axios";
import type { ApiSuccess, AuthData, MessageResponse, Role } from "@/types/api";

export type LoginPayload = { email: string; password: string };

export type RegisterPayload = {
  email: string;
  password: string;
  fullName: string;
  role: Role;
  phone?: string;
  avatarUrl?: string;
  regionId: string;
  zoneId: string;
  woredaId: string;
  kebeleId: string;
  employeeCode?: string;
  supervisorName?: string;
};

export async function login(payload: LoginPayload): Promise<AuthData> {
  const res = await api.post<ApiSuccess<AuthData>>("/auth/login", payload);
  return res.data.data;
}

// Public self-registration (caregiver/hew only — admins are rejected here).
export async function register(payload: RegisterPayload): Promise<AuthData> {
  const res = await api.post<ApiSuccess<AuthData>>("/auth/register", payload);
  return res.data.data;
}

// Admin-only provisioning: create caregiver/HEW/admin accounts. Guarded by
// requireRole("admin") on the backend (POST /auth/admin/users).
export async function adminCreateUser(payload: RegisterPayload): Promise<AuthData> {
  const res = await api.post<ApiSuccess<AuthData>>("/auth/admin/users", payload);
  return res.data.data;
}

export async function refresh(refreshToken: string): Promise<AuthData> {
  const res = await api.post<ApiSuccess<AuthData>>("/auth/refresh", { refreshToken });
  return res.data.data;
}

export async function logout(refreshToken: string): Promise<MessageResponse> {
  const res = await api.post<ApiSuccess<MessageResponse>>("/auth/logout", { refreshToken });
  return res.data.data;
}

export async function forgotPassword(email: string, redirectTo?: string): Promise<MessageResponse> {
  const res = await api.post<ApiSuccess<MessageResponse>>("/auth/forgot-password", {
    email,
    redirectTo,
  });
  return res.data.data;
}

export async function resetPassword(payload: {
  accessToken: string;
  newPassword: string;
}): Promise<MessageResponse> {
  const res = await api.post<ApiSuccess<MessageResponse>>("/auth/reset-password", payload);
  return res.data.data;
}

export async function changePassword(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<MessageResponse> {
  const res = await api.post<ApiSuccess<MessageResponse>>("/auth/change-password", payload);
  return res.data.data;
}
