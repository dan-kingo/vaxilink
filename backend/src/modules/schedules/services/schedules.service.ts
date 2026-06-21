import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import type { ScheduleRule, ScheduleRuleCreate, ScheduleRuleUpdate, ComputedDose } from "../types/schedules.types.js";
import {
  computeScheduleForChild,
  type EngineRule,
  type EngineRecord,
} from "../../../shared/services/schedule-engine.js";

const supabase = getSupabaseClient();

const SELECT_FIELDS =
  "id, vaccine_id, dose_number, recommended_age_days, minimum_interval_days, grace_period_days, is_mandatory, notes, created_at, updated_at";

// --- Schedule Rules CRUD ---

export async function createScheduleRule(input: ScheduleRuleCreate): Promise<ScheduleRule> {
  const { data, error } = await supabase
    .from("immunization_schedule_rules")
    .insert({
      vaccine_id: input.vaccine_id,
      dose_number: input.dose_number,
      recommended_age_days: input.recommended_age_days,
      minimum_interval_days: input.minimum_interval_days ?? 0,
      grace_period_days: input.grace_period_days ?? 0,
      is_mandatory: input.is_mandatory ?? true,
      notes: input.notes ?? null,
    })
    .select(SELECT_FIELDS)
    .single();

  if (error) {
    if (error.code === "23505") throw new ApiError("Schedule rule for this vaccine and dose already exists", 409);
    throw new ApiError(error.message, 400);
  }

  return data as ScheduleRule;
}

export async function getScheduleRuleById(id: string): Promise<ScheduleRule> {
  const { data, error } = await supabase
    .from("immunization_schedule_rules")
    .select(SELECT_FIELDS)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new ApiError(error.message, 500);
  if (!data) throw new ApiError("Schedule rule not found", 404);

  return data as ScheduleRule;
}

export async function listScheduleRules(vaccineId?: string | undefined) {
  let query = supabase
    .from("immunization_schedule_rules")
    .select(SELECT_FIELDS)
    .order("recommended_age_days", { ascending: true })
    .order("dose_number", { ascending: true });

  if (vaccineId) query = query.eq("vaccine_id", vaccineId);

  const { data, error } = await query;

  if (error) throw new ApiError(error.message, 500);
  return (data as ScheduleRule[]) || [];
}

export async function updateScheduleRule(id: string, updates: ScheduleRuleUpdate): Promise<ScheduleRule> {
  const safeFields: (keyof ScheduleRuleUpdate)[] = [
    "recommended_age_days",
    "minimum_interval_days",
    "grace_period_days",
    "is_mandatory",
    "notes",
  ];

  const payload: Record<string, unknown> = {};
  for (const field of safeFields) {
    const val = updates[field];
    if (val !== undefined) {
      payload[field] = val;
    }
  }

  if (Object.keys(payload).length === 0) {
    throw new ApiError("No valid fields to update", 400);
  }

  const { data, error } = await supabase
    .from("immunization_schedule_rules")
    .update(payload)
    .eq("id", id)
    .select(SELECT_FIELDS)
    .single();

  if (error) throw new ApiError(error.message, 400);
  return data as ScheduleRule;
}

export async function deleteScheduleRule(id: string): Promise<void> {
  const { error } = await supabase
    .from("immunization_schedule_rules")
    .delete()
    .eq("id", id);

  if (error) throw new ApiError(error.message, 400);
}

// --- Computed Schedule ---

/**
 * Human-readable age label. Uses weeks for early infancy (EPI doses at 6/10/14
 * weeks), months up to a year, then years — so 42 days reads "6 weeks", not
 * "1 month".
 */
export function daysToAgeLabel(days: number): string {
  if (days <= 0) return "At birth";
  if (days < 140) {
    const weeks = Math.round(days / 7);
    return `${weeks} week${weeks !== 1 ? "s" : ""}`;
  }
  if (days < 365) {
    const months = Math.round(days / 30.44);
    return `${months} month${months !== 1 ? "s" : ""}`;
  }
  const years = Math.floor(days / 365);
  return `${years} year${years !== 1 ? "s" : ""}`;
}

export async function computeChildSchedule(childId: string): Promise<ComputedDose[]> {
  const { data: child, error: childError } = await supabase
    .from("children")
    .select("id, date_of_birth")
    .eq("id", childId)
    .maybeSingle();

  if (childError) throw new ApiError(childError.message, 500);
  if (!child) throw new ApiError("Child not found", 404);

  const { data: records, error: recordsError } = await supabase
    .from("child_vaccine_records")
    .select("vaccine_id, dose_number, administered_on")
    .eq("child_id", childId);

  if (recordsError) throw new ApiError(recordsError.message, 500);

  const { data: rules, error: rulesError } = await supabase
    .from("immunization_schedule_rules")
    .select(`
      ${SELECT_FIELDS},
      vaccine:vaccine_catalog(code, name)
    `);

  if (rulesError) throw new ApiError(rulesError.message, 500);
  if (!rules) return [];

  // Vaccine code/name lookup from the joined catalog.
  const vaccineInfo = new Map<string, { code: string; name: string }>();
  const engineRules: EngineRule[] = [];
  for (const rule of rules) {
    const vaccineRaw = rule.vaccine as unknown;
    const vax = (Array.isArray(vaccineRaw) ? vaccineRaw[0] : vaccineRaw) as { code: string; name: string } | undefined;
    if (!vax) continue;
    vaccineInfo.set(rule.vaccine_id, vax);
    engineRules.push({
      vaccine_id: rule.vaccine_id,
      dose_number: rule.dose_number,
      recommended_age_days: rule.recommended_age_days,
      minimum_interval_days: rule.minimum_interval_days,
      grace_period_days: rule.grace_period_days,
      is_mandatory: rule.is_mandatory,
    });
  }

  const engineRecords: EngineRecord[] = (records ?? []).map((r) => ({
    vaccine_id: r.vaccine_id,
    dose_number: r.dose_number,
    administered_on: r.administered_on,
  }));

  const doses = computeScheduleForChild({
    dateOfBirth: child.date_of_birth,
    rules: engineRules,
    records: engineRecords,
  });

  const result: ComputedDose[] = [];
  for (const dose of doses) {
    const vax = vaccineInfo.get(dose.vaccine_id);
    if (!vax) continue;
    result.push({
      vaccine_id: dose.vaccine_id,
      vaccine_code: vax.code,
      vaccine_name: vax.name,
      dose_number: dose.dose_number,
      recommended_age_days: dose.recommended_age_days,
      recommended_age_label: daysToAgeLabel(dose.recommended_age_days),
      due_date: dose.due_date,
      status: dose.status,
      given_on: dose.given_on,
      is_overdue: dose.is_overdue,
    });
  }

  return result;
}
