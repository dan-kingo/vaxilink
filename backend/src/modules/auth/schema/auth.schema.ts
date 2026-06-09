import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(2),
  role: z.enum(["caregiver", "hew", "admin"]),
  phone: z.string().min(6).optional(),
  avatarUrl: z.string().url().optional(),
  regionId: z.string().uuid(),
  zoneId: z.string().uuid(),
  woredaId: z.string().uuid(),
  kebeleId: z.string().uuid(),
  employeeCode: z.string().min(1).max(50).optional().or(z.literal("").transform(() => undefined)),
  supervisorName: z.string().max(255).optional().or(z.literal("").transform(() => undefined)),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

export const logoutSchema = z.object({
  accessToken: z.string().min(1).optional(),
  refreshToken: z.string().min(1),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
  redirectTo: z.string().url().optional(),
});

export const resetPasswordSchema = z.object({
  accessToken: z.string().min(1),
  newPassword: z.string().min(8),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8),
});
