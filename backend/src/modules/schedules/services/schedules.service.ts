import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import type { ScheduleRule, ScheduleRuleCreate, ScheduleRuleUpdate, ComputedDose } from "../types/schedules.types.js";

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

function daysToAgeLabel(days: number): string {
  if (days === 0) return "At birth";
  const weeks = Math.floor(days / 7);
  const months = Math.floor(days / 30);
  if (months >= 1) return `${months} month${months > 1 ? "s" : ""}`;
  return `${weeks} week${weeks > 1 ? "s" : ""}`;
}

export async function computeChildSchedule(childId: string): Promise<ComputedDose[]> {
  const { data: child, error: childError } = await supabase
    .from("children")
    .select("id, date_of_birth")
    .eq("id", childId)
    .maybeSingle();

  if (childError) throw new ApiError(childError.message, 500);
  if (!child) throw new ApiError("Child not found", 404);

  const dob = new Date(child.date_of_birth);
  const today = new Date();
  const ageInDays = Math.floor((today.getTime() - dob.getTime()) / (1000 * 60 * 60 * 24));

  const { data: records, error: recordsError } = await supabase
    .from("child_vaccine_records")
    .select("vaccine_id, dose_number, administered_on")
    .eq("child_id", childId);

  if (recordsError) throw new ApiError(recordsError.message, 500);

  const givenMap = new Map<string, { dose_number: number; administered_on: string }>();
  if (records) {
    for (const r of records) {
      const key = `${r.vaccine_id}-d${r.dose_number}`;
      givenMap.set(key, { dose_number: r.dose_number, administered_on: r.administered_on });
    }
  }

  const { data: rules, error: rulesError } = await supabase
    .from("immunization_schedule_rules")
    .select(`
      ${SELECT_FIELDS},
      vaccine:vaccine_catalog(code, name)
    `)
    .order("recommended_age_days", { ascending: true })
    .order("dose_number", { ascending: true });

  if (rulesError) throw new ApiError(rulesError.message, 500);
  if (!rules) return [];

  const result: ComputedDose[] = [];

  for (const rule of rules) {
    const vaccineRaw = rule.vaccine as unknown;
    const vax = (Array.isArray(vaccineRaw) ? vaccineRaw[0] : vaccineRaw) as { code: string; name: string } | undefined;
    if (!vax) continue;

    const key = `${rule.vaccine_id}-d${rule.dose_number}`;
    const given = givenMap.get(key);

    const dueDate = new Date(dob);
    dueDate.setDate(dueDate.getDate() + rule.recommended_age_days);

    let status: "given" | "due" | "upcoming";

    if (given) {
      status = "given";
    } else if (ageInDays >= rule.recommended_age_days) {
      status = "due";
    } else {
      status = "upcoming";
    }

    const isOverdue = status === "due" && ageInDays > rule.recommended_age_days + rule.grace_period_days;

    result.push({
      vaccine_id: rule.vaccine_id,
      vaccine_code: vax.code,
      vaccine_name: vax.name,
      dose_number: rule.dose_number,
      recommended_age_days: rule.recommended_age_days,
      recommended_age_label: daysToAgeLabel(rule.recommended_age_days),
      due_date: dueDate.toISOString().split("T")[0]!,
      status,
      given_on: given ? given.administered_on : null,
      is_overdue: isOverdue,
    });
  }

  return result;
}
