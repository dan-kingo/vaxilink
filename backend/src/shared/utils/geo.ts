import { getSupabaseClient } from "../../database/index.js";
import ApiError from "../../errors/ApiError.js";

const supabase = getSupabaseClient();

/**
 * Validates that a region → zone → woreda → kebele chain is internally
 * consistent (each id belongs to its claimed parent). Shared by the children
 * and households services so the geography rules live in one place.
 *
 * Throws ApiError(400) on any mismatch / missing id, ApiError(500) on a query
 * failure.
 */
export async function verifyAreaChain(
  region_id: string,
  zone_id: string,
  woreda_id: string,
  kebele_id: string,
): Promise<void> {
  const { data: kebele, error: ke } = await supabase
    .from("kebeles")
    .select("woreda_id")
    .eq("id", kebele_id)
    .maybeSingle();

  if (ke) throw new ApiError(ke.message, 500);
  if (!kebele) throw new ApiError("kebele_id not found", 400);
  if (kebele.woreda_id !== woreda_id) throw new ApiError("kebele_id does not belong to given woreda_id", 400);

  const { data: woreda, error: we } = await supabase
    .from("woredas")
    .select("zone_id")
    .eq("id", woreda_id)
    .maybeSingle();

  if (we) throw new ApiError(we.message, 500);
  if (!woreda) throw new ApiError("woreda_id not found", 400);
  if (woreda.zone_id !== zone_id) throw new ApiError("woreda_id does not belong to given zone_id", 400);

  const { data: zone, error: ze } = await supabase
    .from("zones")
    .select("region_id")
    .eq("id", zone_id)
    .maybeSingle();

  if (ze) throw new ApiError(ze.message, 500);
  if (!zone) throw new ApiError("zone_id not found", 400);
  if (zone.region_id !== region_id) throw new ApiError("zone_id does not belong to given region_id", 400);
}
