import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import type { ImmunizationCardData } from "../types/immunization-card.types.js";
import {
  computeScheduleForChild,
  summarizeSchedule,
  type EngineRule,
  type EngineRecord,
} from "../../../shared/services/schedule-engine.js";

const supabase = getSupabaseClient();

export async function getImmunizationCardData(
  childId: string,
): Promise<ImmunizationCardData> {
  const { data: child, error: childError } = await supabase
    .from("children")
    .select(`
      id, first_name, last_name, sex, date_of_birth, photo_url,
      caregiver_profile_id,
      kebele_id, woreda_id, zone_id, region_id
    `)
    .eq("id", childId)
    .maybeSingle();

  if (childError) throw new ApiError(childError.message, 500);
  if (!child) throw new ApiError("Child not found", 404);

  const now = new Date();
  const dob = new Date(child.date_of_birth);
  const ageMonths = Math.floor((now.getTime() - dob.getTime()) / (1000 * 60 * 60 * 24 * 30.44));

  // Caregiver
  let caregiver: { full_name: string; phone: string | null } | null = null;
  if (child.caregiver_profile_id) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, phone")
      .eq("id", child.caregiver_profile_id)
      .maybeSingle();

    if (profile) caregiver = profile;
  }

  // Area names
  const [kebeleRes, woredaRes, zoneRes, regionRes] = await Promise.all([
    supabase.from("kebeles").select("name").eq("id", child.kebele_id).maybeSingle(),
    supabase.from("woredas").select("name").eq("id", child.woreda_id).maybeSingle(),
    supabase.from("zones").select("name").eq("id", child.zone_id).maybeSingle(),
    supabase.from("regions").select("name").eq("id", child.region_id).maybeSingle(),
  ]);

  const area = {
    kebele: (kebeleRes.data as { name: string } | null)?.name ?? "Unknown",
    woreda: (woredaRes.data as { name: string } | null)?.name ?? "Unknown",
    zone: (zoneRes.data as { name: string } | null)?.name ?? "Unknown",
    region: (regionRes.data as { name: string } | null)?.name ?? "Unknown",
  };

  // Vaccine records
  const { data: vaccineRecords } = await supabase
    .from("child_vaccine_records")
    .select(`
      vaccine_id, dose_number, administered_on, facility_id, batch_number
    `)
    .eq("child_id", childId)
    .order("administered_on", { ascending: true });

  // Load the full vaccine catalog once (it is small) so both administered and
  // upcoming doses can be named without the previous, buggy size-guarded fetch.
  const { data: vaccines } = await supabase
    .from("vaccine_catalog")
    .select("id, name");

  const vaccineNameMap = new Map<string, string>();
  if (vaccines) {
    for (const v of vaccines) {
      vaccineNameMap.set(v.id, v.name);
    }
  }

  const facilityIds = [
    ...new Set((vaccineRecords ?? []).map((r) => r.facility_id).filter(Boolean)),
  ] as string[];

  const facilityNameMap = new Map<string, string>();
  if (facilityIds.length > 0) {
    const { data: facilities } = await supabase
      .from("clinics")
      .select("id, name")
      .in("id", facilityIds);

    if (facilities) {
      for (const f of facilities) {
        facilityNameMap.set(f.id, f.name);
      }
    }
  }

  const records = (vaccineRecords ?? []).map((r) => ({
    vaccine_name: vaccineNameMap.get(r.vaccine_id) ?? "Unknown",
    dose_number: r.dose_number,
    administered_on: r.administered_on,
    facility_name: r.facility_id ? (facilityNameMap.get(r.facility_id) ?? null) : null,
    batch_number: r.batch_number ?? null,
  }));

  // Upcoming doses + summary, computed by the shared schedule engine so the
  // card agrees with /schedules/compute, reminders, and analytics.
  const { data: rules } = await supabase
    .from("immunization_schedule_rules")
    .select("vaccine_id, dose_number, recommended_age_days, minimum_interval_days, grace_period_days, is_mandatory");

  const engineRules: EngineRule[] = (rules ?? []).map((r) => ({
    vaccine_id: r.vaccine_id,
    dose_number: r.dose_number,
    recommended_age_days: r.recommended_age_days,
    minimum_interval_days: r.minimum_interval_days,
    grace_period_days: r.grace_period_days,
    is_mandatory: r.is_mandatory,
  }));

  const engineRecords: EngineRecord[] = (vaccineRecords ?? []).map((r) => ({
    vaccine_id: r.vaccine_id,
    dose_number: r.dose_number,
    administered_on: r.administered_on,
  }));

  const doses = computeScheduleForChild({
    dateOfBirth: child.date_of_birth,
    rules: engineRules,
    records: engineRecords,
  });

  const upcoming: ImmunizationCardData["upcoming"] = doses
    .filter((d) => d.status !== "given")
    .map((d) => ({
      vaccine_name: vaccineNameMap.get(d.vaccine_id) ?? "Unknown",
      dose_number: d.dose_number,
      due_date: d.due_date,
      // Surface overdue distinctly from plain "due" (previously never flagged).
      status: d.is_overdue ? "overdue" : d.status,
    }));

  const summary = summarizeSchedule(doses);

  return {
    child: {
      first_name: child.first_name,
      last_name: child.last_name ?? null,
      sex: child.sex,
      date_of_birth: child.date_of_birth,
      age_months: ageMonths,
      photo_url: child.photo_url ?? null,
    },
    caregiver,
    area,
    records,
    upcoming,
    summary: {
      // Administered doses on record (what the caregiver sees as "given").
      total_given: records.length,
      total_due: summary.total_due,
      total_upcoming: summary.total_upcoming,
      // Mandatory-based completion, clamped to ≤100% (never counts off-schedule
      // records, so it can no longer exceed 100%).
      completion_percentage: summary.completion_percentage,
    },
  };
}
