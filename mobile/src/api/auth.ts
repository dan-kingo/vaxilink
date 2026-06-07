import { client } from "./client"
import type { ApiResponse, AuthData, MessageResponse } from "@/types/api"

export function login(email: string, password: string) {
  return client.post<ApiResponse<AuthData>>("/auth/login", { email, password })
}

export function register(data: {
  email: string
  password: string
  fullName: string
  role: "caregiver" | "hew"
  phone?: string
  regionId: string
  zoneId: string
  woredaId: string
  kebeleId: string
  employeeCode?: string
  supervisorName?: string
}) {
  return client.post<ApiResponse<AuthData>>("/auth/register", data)
}

export function refresh(refreshToken: string) {
  return client.post<ApiResponse<AuthData>>("/auth/refresh", { refreshToken })
}

export function logout(refreshToken?: string) {
  return client.post<ApiResponse<MessageResponse>>("/auth/logout", { refreshToken })
}

export function forgotPassword(email: string) {
  return client.post<ApiResponse<MessageResponse>>("/auth/forgot-password", { email })
}

export function resetPassword(data: {
  accessToken: string
  newPassword: string
}) {
  return client.post<ApiResponse<MessageResponse>>("/auth/reset-password", data)
}

export function changePassword(data: {
  currentPassword: string
  newPassword: string
}) {
  return client.post<ApiResponse<MessageResponse>>("/auth/change-password", data)
}
