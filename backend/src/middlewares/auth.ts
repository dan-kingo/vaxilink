import type { Request, Response, NextFunction } from "express";
import { getSupabaseClient } from "../database/index.js";
import { sendError } from "../utils/response.js";
import type { AuthProfile } from "../modules/auth/types/auth.types.js";

const supabase = getSupabaseClient();

function extractToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header) return null;
  const parts = header.split(" ");
  if (parts.length !== 2 || parts[0] !== "Bearer") return null;
  return parts[1] ?? null;
}

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const token = extractToken(req);
    if (!token) {
      return sendError(res, "Authentication required", 401);
    }

    const { data: userData, error: userError } =
      await supabase.auth.getUser(token);

    if (userError || !userData.user) {
      return sendError(res, "Invalid or expired token", 401);
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select(
        "id, role, full_name, phone, avatar_url, region_id, zone_id, woreda_id, kebele_id, is_active",
      )
      .eq("id", userData.user.id)
      .maybeSingle();

    if (profileError || !profile) {
      return sendError(res, "Profile not found", 404);
    }

    if (!(profile as AuthProfile).is_active) {
      return sendError(res, "Account is deactivated", 403);
    }

    req.user = profile as AuthProfile;
    return next();
  } catch (err) {
    return sendError(res, "Authentication failed", 500);
  }
}

export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return sendError(res, "Authentication required", 401);
    }
    if (!roles.includes(req.user.role)) {
      return sendError(res, "Insufficient permissions", 403);
    }
    return next();
  };
}

export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  try {
    const token = extractToken(req);
    if (!token) return next();

    const { data: userData, error: userError } =
      await supabase.auth.getUser(token);

    if (userError || !userData.user) {
      return next();
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select(
        "id, role, full_name, phone, avatar_url, region_id, zone_id, woreda_id, kebele_id, is_active",
      )
      .eq("id", userData.user.id)
      .maybeSingle();

    if (profile && (profile as AuthProfile).is_active) {
      req.user = profile as AuthProfile;
    }

    return next();
  } catch {
    return next();
  }
}
