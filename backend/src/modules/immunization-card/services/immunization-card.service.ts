import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import type { ImmunizationCardData } from "../types/immunization-card.types.js";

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

  const vaccineIds = [...new Set((vaccineRecords ?? []).map((r) => r.vaccine_id))];

  const { data: vaccines } = await supabase
    .from("vaccine_catalog")
    .select("id, name")
    .in("id", vaccineIds);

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

  // Upcoming doses
  const { data: rules } = await supabase
    .from("immunization_schedule_rules")
    .select("vaccine_id, dose_number, recommended_age_days");

  const givenSet = new Set<string>();
  for (const r of vaccineRecords ?? []) {
    givenSet.add(`${r.vaccine_id}:d${r.dose_number}`);
  }

  const vaccineNamesAll = new Map<string, string>();
  if (vaccineIds.length < 50) {
    const { data: allVaccines } = await supabase
      .from("vaccine_catalog")
      .select("id, name");

    if (allVaccines) {
      for (const v of allVaccines) {
        vaccineNamesAll.set(v.id, v.name);
      }
    }
  }

  const ageDays = Math.floor((now.getTime() - dob.getTime()) / (1000 * 60 * 60 * 24));
  const upcoming: ImmunizationCardData["upcoming"] = [];
  let totalDue = 0;
  let totalUpcoming = 0;

  for (const rule of rules ?? []) {
    const key = `${rule.vaccine_id}:d${rule.dose_number}`;
    if (givenSet.has(key)) continue;

    const dueDate = new Date(dob);
    dueDate.setDate(dueDate.getDate() + rule.recommended_age_days);
    const dueDateStr = dueDate.toISOString().split("T")[0]!;

    const isDue = ageDays >= rule.recommended_age_days;
    if (isDue) totalDue++;
    else totalUpcoming++;

    upcoming.push({
      vaccine_name: vaccineNamesAll.get(rule.vaccine_id) ?? "Unknown",
      dose_number: rule.dose_number,
      due_date: dueDateStr,
      status: isDue ? "due" : "upcoming",
    });
  }

  const totalGiven = records.length;
  const totalDoses = (rules ?? []).length;
  const completionPercentage = totalDoses > 0
    ? Math.round((totalGiven / totalDoses) * 100 * 100) / 100
    : 0;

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
      total_given: totalGiven,
      total_due: totalDue,
      total_upcoming: totalUpcoming,
      completion_percentage: completionPercentage,
    },
  };
}
