import { z } from "zod"

export const loginSchema = z.object({
  email: z.string().trim().min(1, "Email is required").email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
})

export const registerSchema = z
  .object({
    email: z.string().trim().min(1, "Email is required").email("Invalid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
    fullName: z.string().trim().min(2, "Name must be at least 2 characters"),
    role: z.enum(["caregiver", "hew"]),
    phone: z.string().optional(),
    regionId: z.string().min(1, "Region is required"),
    zoneId: z.string().min(1, "Zone is required"),
    woredaId: z.string().min(1, "Woreda is required"),
    kebeleId: z.string().min(1, "Kebele is required"),
    employeeCode: z.string().optional(),
    supervisorName: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })
  .superRefine((data, ctx) => {
    if (data.role === "hew" && (!data.employeeCode || data.employeeCode.trim() === "")) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Employee code is required for HEW registrations",
        path: ["employeeCode"],
      })
    }
  })

export const forgotPasswordSchema = z.object({
  email: z.string().email("Invalid email address"),
})

export const resetPasswordSchema = z
  .object({
    accessToken: z.string().min(1),
    newPassword: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })

export type LoginForm = z.infer<typeof loginSchema>
export type RegisterForm = z.infer<typeof registerSchema>
export type ForgotPasswordForm = z.infer<typeof forgotPasswordSchema>
export type ResetPasswordForm = z.infer<typeof resetPasswordSchema>
