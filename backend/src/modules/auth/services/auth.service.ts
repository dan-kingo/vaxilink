import { getSupabaseClient, createAuthClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import type { AuthProfile } from "../types/auth.types.js";
import { mapSession } from "../utils/auth.utils.js";
import {
  adminCreateUserSchema,
  forgotPasswordSchema,
  loginSchema,
  logoutSchema,
  refreshSchema,
  registerSchema,
  resetPasswordSchema,
} from "../schema/auth.schema.js";
import { z } from "zod";

type RegisterInput = z.infer<typeof registerSchema>;
type AdminCreateUserInput = z.infer<typeof adminCreateUserSchema>;
type LoginInput = z.infer<typeof loginSchema>;
type RefreshInput = z.infer<typeof refreshSchema>;
type LogoutInput = z.infer<typeof logoutSchema>;
type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

const supabase = getSupabaseClient();

async function getProfile(userId: string): Promise<AuthProfile> {
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, role, full_name, phone, avatar_url, region_id, zone_id, woreda_id, kebele_id, is_active",
    )
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw new ApiError(error.message, 500);
  }

  if (!data) {
    throw new ApiError("Profile not found", 404);
  }

  return data as AuthProfile;
}

async function createExtensionProfile(userId: string, kebeleId: string, role: string, input: AdminCreateUserInput) {
  if (role === "caregiver") {
    const { error } = await supabase.from("caregiver_profiles").insert({
      profile_id: userId,
    });
    if (error && error.code !== "23505") throw new ApiError(error.message, 400);

    const matchingHews = await supabase
      .from("hew_kebele_assignments")
      .select("hew_profile_id")
      .eq("kebele_id", kebeleId)
      .or(`ends_on.is.null,ends_on.gte.${new Date().toISOString().split("T")[0]}`);

    if (matchingHews.error) throw new ApiError(matchingHews.error.message, 500);
    if (matchingHews.data) {
      const assignments = matchingHews.data.map((a: { hew_profile_id: string }) => ({
        hew_profile_id: a.hew_profile_id,
        caregiver_profile_id: userId,
        assigned_by_profile_id: null,
      }));
      if (assignments.length > 0) {
        const { error: insErr } = await supabase
          .from("hew_caregiver_assignments")
          .upsert(assignments, { onConflict: "hew_profile_id,caregiver_profile_id" });
        if (insErr) throw new ApiError(insErr.message, 400);
      }
    }
  }

  if (role === "hew") {
    if (!input.employeeCode) {
      throw new ApiError("employeeCode is required for HEW registration", 400);
    }
    const { error } = await supabase.from("hew_profiles").insert({
      profile_id: userId,
      employee_code: input.employeeCode,
      supervisor_name: input.supervisorName ?? null,
    });
    if (error) {
      if (error.code === "23505") throw new ApiError("Employee code already in use", 409);
      throw new ApiError(error.message, 400);
    }

    const { error: kaError } = await supabase.from("hew_kebele_assignments").insert({
      hew_profile_id: userId,
      kebele_id: kebeleId,
      is_primary: true,
      starts_on: new Date().toISOString().split("T")[0],
    });
    if (kaError) throw new ApiError(kaError.message, 400);
  }
}

async function createAccount(input: AdminCreateUserInput) {
  if (input.role === "hew" && !input.employeeCode) {
    throw new ApiError("employeeCode is required for HEW registration", 400);
  }

  const authClient = createAuthClient();
  const { data: signUpData, error: signUpError } = await authClient.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: {
        full_name: input.fullName,
        role: input.role,
        phone: input.phone ?? null,
      },
    },
  });

  if (signUpError) {
    throw new ApiError(signUpError.message, 400);
  }

  if (!signUpData.user) {
    throw new ApiError("Unable to create account", 400);
  }

  const profilePayload = {
    id: signUpData.user.id,
    role: input.role,
    full_name: input.fullName,
    phone: input.phone ?? null,
    avatar_url: input.avatarUrl ?? null,
    region_id: input.regionId,
    zone_id: input.zoneId,
    woreda_id: input.woredaId,
    kebele_id: input.kebeleId,
    is_active: true,
  };

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .insert(profilePayload)
    .select(
      "id, role, full_name, phone, avatar_url, region_id, zone_id, woreda_id, kebele_id, is_active",
    )
    .single();

  if (profileError) {
    await supabase.auth.admin.deleteUser(signUpData.user.id);
    throw new ApiError(profileError.message, 400);
  }

  await createExtensionProfile(signUpData.user.id, input.kebeleId, input.role, input);

  const emailConfirmationRequired = !signUpData.session;

  return {
    user: signUpData.user,
    profile: profile as AuthProfile,
    session: signUpData.session ? mapSession(signUpData.session) : null,
    emailConfirmationRequired,
    message: emailConfirmationRequired
      ? "Registration successful. Please check your email to confirm your account."
      : "Account created successfully",
  };
}

/**
 * Public self-registration. Only `caregiver` and `hew` are allowed — the Zod
 * schema enforces this, and we re-check defensively here in case the service is
 * ever called with an unvalidated payload (e.g. from another module or a test).
 */
export async function register(input: RegisterInput) {
  if ((input.role as string) === "admin") {
    throw new ApiError("Admin accounts cannot be self-registered", 403);
  }
  return createAccount(input);
}

/**
 * Admin-only provisioning. An authenticated admin may create accounts of any
 * role, including other admins and HEWs. Guarded at the route layer by
 * requireRole("admin").
 */
export async function adminCreateUser(input: AdminCreateUserInput) {
  return createAccount(input);
}

export async function login(input: LoginInput) {
  const authClient = createAuthClient();
  const { data, error } = await authClient.auth.signInWithPassword({
    email: input.email,
    password: input.password,
  });

  if (error) {
    throw new ApiError(error.message, 401);
  }

  if (!data.session || !data.user) {
    throw new ApiError("Unable to login", 401);
  }

  const profile = await getProfile(data.user.id);

  return {
    user: data.user,
    profile,
    session: mapSession(data.session),
  };
}

export async function refresh(input: RefreshInput) {
  const authClient = createAuthClient();
  const { data, error } = await authClient.auth.refreshSession({
    refresh_token: input.refreshToken,
  });

  if (error) {
    throw new ApiError(error.message, 401);
  }

  if (!data.session || !data.user) {
    throw new ApiError("Unable to refresh session", 401);
  }

  const profile = await getProfile(data.user.id);

  return {
    user: data.user,
    profile,
    session: mapSession(data.session),
  };
}

export async function logout(input: LogoutInput) {
  const authClient = createAuthClient();
  if (input.accessToken) {
    const { error: sessionError } = await authClient.auth.setSession({
      access_token: input.accessToken,
      refresh_token: input.refreshToken,
    });

    if (sessionError) {
      throw new ApiError(sessionError.message, 401);
    }
  }

  const { error } = await authClient.auth.signOut({ scope: "global" });

  if (error) {
    throw new ApiError(error.message, 400);
  }

  return { message: "Logged out successfully" };
}

export async function forgotPassword(input: ForgotPasswordInput) {
  const { error } = await supabase.auth.resetPasswordForEmail(
    input.email,
    input.redirectTo ? { redirectTo: input.redirectTo } : undefined,
  );

  if (error) {
    throw new ApiError(error.message, 400);
  }

  return {
    message: "Password reset email sent",
  };
}

export async function changePassword(userId: string, input: { currentPassword: string; newPassword: string }) {
  const { data: userData, error: userError } =
    await supabase.auth.admin.getUserById(userId);

  if (userError || !userData.user) {
    throw new ApiError("User not found", 404);
  }

  const email = userData.user.email;
  if (!email) {
    throw new ApiError("User email not found", 400);
  }

  const authClient = createAuthClient();
  const { error: signInError } = await authClient.auth.signInWithPassword({
    email,
    password: input.currentPassword,
  });

  if (signInError) {
    throw new ApiError("Current password is incorrect", 401);
  }

  const { error: updateError } = await supabase.auth.admin.updateUserById(userId, {
    password: input.newPassword,
  });

  if (updateError) {
    throw new ApiError(updateError.message, 400);
  }

  return { message: "Password changed successfully" };
}

export async function resetPassword(input: ResetPasswordInput) {
  const { data: userData, error: userError } = await supabase.auth.getUser(
    input.accessToken,
  );

  if (userError) {
    throw new ApiError(userError.message, 401);
  }

  if (!userData.user) {
    throw new ApiError("Invalid access token", 401);
  }

  const { error } = await supabase.auth.admin.updateUserById(userData.user.id, {
    password: input.newPassword,
  });

  if (error) {
    throw new ApiError(error.message, 400);
  }

  return {
    message: "Password updated successfully",
  };
}
