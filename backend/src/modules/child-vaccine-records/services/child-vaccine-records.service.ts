import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import { clearAnalyticsCache } from "../../analytics/services/analytics.service.js";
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
    .select("id, date_of_birth")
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

  // --- Clinical validation (G8) ---

  // Date sanity: not in the future, not before the child was born.
  const today = new Date().toISOString().slice(0, 10);
  if (input.administered_on > today) {
    throw new ApiError("administered_on cannot be in the future", 400);
  }
  if (input.administered_on < child.date_of_birth) {
    throw new ApiError("administered_on cannot be before the child's date of birth", 400);
  }

  // The (vaccine, dose) must correspond to a defined schedule rule.
  const { data: rule, error: ruleError } = await supabase
    .from("immunization_schedule_rules")
    .select("id")
    .eq("vaccine_id", input.vaccine_id)
    .eq("dose_number", input.dose_number)
    .maybeSingle();

  if (ruleError) throw new ApiError(ruleError.message, 500);
  if (!rule) {
    throw new ApiError(
      `No schedule rule defines dose ${input.dose_number} for this vaccine`,
      400,
    );
  }

  // Doses must be recorded in order: dose N-1 must already exist before dose N.
  if (input.dose_number > 1) {
    const { data: prevDose, error: prevError } = await supabase
      .from("child_vaccine_records")
      .select("id")
      .eq("child_id", input.child_id)
      .eq("vaccine_id", input.vaccine_id)
      .eq("dose_number", input.dose_number - 1)
      .maybeSingle();

    if (prevError) throw new ApiError(prevError.message, 500);
    if (!prevDose) {
      throw new ApiError(
        `Dose ${input.dose_number - 1} must be recorded before dose ${input.dose_number}`,
        400,
      );
    }
  }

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

  clearAnalyticsCache();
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
