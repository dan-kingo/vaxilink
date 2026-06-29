import { getSupabaseClient } from "../../database/index.js";
import ApiError from "../../errors/ApiError.js";
import type { AuthProfile } from "../../modules/auth/types/auth.types.js";

const supabase = getSupabaseClient();

/**
 * Access-scoping helpers.
 *
 * The backend talks to Postgres with the Supabase service-role key, so RLS is
 * bypassed for all API traffic. Ownership / kebele scoping therefore has to be
 * enforced here, in the service layer. These helpers centralize that logic so
 * every child-related endpoint applies the same rules:
 *   - admin     → full access
 *   - caregiver → only their own children
 *   - hew       → only children in their assigned kebeles
 */

type ChildAccessInfo = {
  id: string;
  caregiver_profile_id: string | null;
  kebele_id: string;
};

/** Kebele ids a HEW is actively assigned to (excludes historical/ended assignments). */
export async function getHewKebeleIds(hewProfileId: string): Promise<string[]> {
  const today = new Date().toISOString().split("T")[0];
  const { data, error } = await supabase
    .from("hew_kebele_assignments")
    .select("kebele_id")
    .eq("hew_profile_id", hewProfileId)
    .or(`ends_on.is.null,ends_on.gte.${today}`);

  if (error) throw new ApiError(error.message, 500);
  return (data ?? []).map((row) => row.kebele_id as string);
}

/** Child ids that live in any of a HEW's assigned kebeles. */
export async function getChildIdsInHewKebeles(hewProfileId: string): Promise<string[]> {
  const kebeleIds = await getHewKebeleIds(hewProfileId);
  if (kebeleIds.length === 0) return [];

  const { data, error } = await supabase
    .from("children")
    .select("id")
    .in("kebele_id", kebeleIds);

  if (error) throw new ApiError(error.message, 500);
  return (data ?? []).map((row) => row.id as string);
}

/** Child ids owned by a caregiver. */
export async function getCaregiverChildIds(caregiverProfileId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from("children")
    .select("id")
    .eq("caregiver_profile_id", caregiverProfileId);

  if (error) throw new ApiError(error.message, 500);
  return (data ?? []).map((row) => row.id as string);
}

async function loadChildForAccess(childId: string): Promise<ChildAccessInfo> {
  const { data, error } = await supabase
    .from("children")
    .select("id, caregiver_profile_id, kebele_id")
    .eq("id", childId)
    .maybeSingle();

  if (error) throw new ApiError(error.message, 500);
  if (!data) throw new ApiError("Child not found", 404);
  return data as ChildAccessInfo;
}

/**
 * Returns true when `user` may access the given child.
 * Throws 404 (not 403) when the child does not exist, so existence is not
 * leaked differently to authorized vs unauthorized callers.
 */
export async function canAccessChild(user: AuthProfile, childId: string): Promise<boolean> {
  if (user.role === "admin") return true;

  const child = await loadChildForAccess(childId);

  if (user.role === "caregiver") {
    return child.caregiver_profile_id === user.id;
  }

  if (user.role === "hew") {
    const kebeleIds = await getHewKebeleIds(user.id);
    return kebeleIds.includes(child.kebele_id);
  }

  return false;
}

/** Throws 403 when `user` may not access the child (404 when it doesn't exist). */
export async function assertCanAccessChild(user: AuthProfile, childId: string): Promise<void> {
  const allowed = await canAccessChild(user, childId);
  if (!allowed) {
    throw new ApiError("You do not have access to this child", 403);
  }
}
