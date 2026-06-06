import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import type { ChildVaccineRecord, ChildVaccineRecordCreate } from "../types/child-vaccine-records.types.js";

const supabase = getSupabaseClient();

const SELECT_FIELDS =
  "id, child_id, vaccine_id, dose_number, administered_on, recorded_by_profile_id, facility_id, batch_number, notes, source, created_at, updated_at";

export async function createVaccineRecord(
  input: ChildVaccineRecordCreate,
  recordedByProfileId: string | undefined,
): Promise<ChildVaccineRecord> {
  const { data: child, error: childError } = await supabase
    .from("children")
    .select("id")
    .eq("id", input.child_id)
    .maybeSingle();

  if (childError) throw new ApiError(childError.message, 500);
  if (!child) throw new ApiError("Child not found", 404);

  const { data: vaccine, error: vaccineError } = await supabase
    .from("vaccine_catalog")
    .select("id")
    .eq("id", input.vaccine_id)
    .maybeSingle();

  if (vaccineError) throw new ApiError(vaccineError.message, 500);
  if (!vaccine) throw new ApiError("Vaccine not found", 404);

  const { data, error } = await supabase
    .from("child_vaccine_records")
    .insert({
      child_id: input.child_id,
      vaccine_id: input.vaccine_id,
      dose_number: input.dose_number,
      administered_on: input.administered_on,
      recorded_by_profile_id: recordedByProfileId ?? null,
      facility_id: input.facility_id ?? null,
      batch_number: input.batch_number ?? null,
      notes: input.notes ?? null,
      source: input.source ?? "web",
    })
    .select(SELECT_FIELDS)
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new ApiError(
        "Duplicate vaccine record: this dose has already been recorded for this child",
        409,
      );
    }
    throw new ApiError(error.message, 400);
  }

  return data as ChildVaccineRecord;
}

export async function listVaccineRecords(childId: string): Promise<ChildVaccineRecord[]> {
  const { data, error } = await supabase
    .from("child_vaccine_records")
    .select(SELECT_FIELDS)
    .eq("child_id", childId)
    .order("created_at", { ascending: false });

  if (error) throw new ApiError(error.message, 500);
  return (data as ChildVaccineRecord[]) || [];
}
