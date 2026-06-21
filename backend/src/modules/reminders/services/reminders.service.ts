import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import type { Reminder, ReminderCreate, ReminderUpdate, ReminderWithChild } from "../types/reminders.types.js";
import {
  computeScheduleForChild,
  type EngineRule,
  type EngineRecord,
} from "../../../shared/services/schedule-engine.js";

const supabase = getSupabaseClient();

type ChildRow = { id: string; date_of_birth: string };
type RecordRow = { child_id: string; vaccine_id: string; dose_number: number; administered_on: string };

/** Group vaccine records by child id into engine-ready records. */
function groupRecordsByChild(records: RecordRow[] | null): Map<string, EngineRecord[]> {
  const map = new Map<string, EngineRecord[]>();
  for (const r of records ?? []) {
    const list = map.get(r.child_id) ?? [];
    list.push({ vaccine_id: r.vaccine_id, dose_number: r.dose_number, administered_on: r.administered_on });
    map.set(r.child_id, list);
  }
  return map;
}

const SELECT_FIELDS =
  "id, child_id, vaccine_id, due_date, reminder_type, channel, status, scheduled_at, sent_at, payload, created_at, updated_at";

export async function createReminder(input: ReminderCreate): Promise<Reminder> {
  const { data, error } = await supabase
    .from("reminders")
    .insert({
      child_id: input.child_id,
      vaccine_id: input.vaccine_id ?? null,
      due_date: input.due_date,
      reminder_type: input.reminder_type,
      channel: input.channel ?? "push",
      payload: input.payload ?? {},
    })
    .select(SELECT_FIELDS)
    .single();

  if (error) throw new ApiError(error.message, 400);
  return data as Reminder;
}

export async function getReminderById(id: string): Promise<Reminder> {
  const { data, error } = await supabase
    .from("reminders")
    .select(SELECT_FIELDS)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new ApiError(error.message, 500);
  if (!data) throw new ApiError("Reminder not found", 404);
  return data as Reminder;
}

export async function listReminders(params: {
  page: number;
  limit: number;
  child_id?: string | undefined;
  status?: string | undefined;
  reminder_type?: string | undefined;
}) {
  const page = Math.max(1, params.page);
  const limit = Math.min(100, Math.max(1, params.limit));
  const from = (page - 1) * limit;
  const to = page * limit - 1;

  let query = supabase
    .from("reminders")
    .select(SELECT_FIELDS, { count: "exact" })
    .order("due_date", { ascending: false });

  if (params.child_id) query = query.eq("child_id", params.child_id);
  if (params.status) query = query.eq("status", params.status);
  if (params.reminder_type) query = query.eq("reminder_type", params.reminder_type);

  const { data, count, error } = await query.range(from, to);

  if (error) throw new ApiError(error.message, 500);
  return {
    data: (data as Reminder[]) || [],
    total: count || 0,
    page,
    limit,
  };
}

export async function updateReminder(id: string, updates: ReminderUpdate): Promise<Reminder> {
  const safeFields: (keyof ReminderUpdate)[] = ["status", "sent_at", "payload"];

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
    .from("reminders")
    .update(payload)
    .eq("id", id)
    .select(SELECT_FIELDS)
    .single();

  if (error) throw new ApiError(error.message, 400);
  return data as Reminder;
}

export async function deleteReminder(id: string): Promise<void> {
  const { error } = await supabase
    .from("reminders")
    .delete()
    .eq("id", id);

  if (error) throw new ApiError(error.message, 400);
}

export async function listMyReminders(profileId: string) {
  const { data: children, error: childError } = await supabase
    .from("children")
    .select("id")
    .eq("caregiver_profile_id", profileId);

  if (childError) throw new ApiError(childError.message, 500);

  const childIds = (children ?? []).map((c) => c.id);
  if (childIds.length === 0) return [];

  const { data, error } = await supabase
    .from("reminders")
    .select(`
      id,
      child_id,
      vaccine_id,
      due_date,
      reminder_type,
      channel,
      status,
      scheduled_at,
      sent_at,
      payload,
      created_at,
      updated_at,
      child:child_id (first_name, last_name)
    `)
    .in("child_id", childIds)
    .order("due_date", { ascending: false });

  if (error) throw new ApiError(error.message, 500);
  return (data ?? []) as unknown as ReminderWithChild[];
}

export async function getDueReminders(): Promise<Reminder[]> {
  const today = new Date().toISOString().split("T")[0];

  const { data, error } = await supabase
    .from("reminders")
    .select(`
      ${SELECT_FIELDS},
      child:child_id (first_name, last_name, caregiver_profile_id)
    `)
    .eq("status", "pending")
    .eq("channel", "push")
    .lte("due_date", today)
    .order("due_date", { ascending: true });

  if (error) throw new ApiError(error.message, 500);
  return (data as Reminder[]) || [];
}

export async function generateUpcomingReminders(): Promise<number> {
  const today = new Date();
  const sevenDays = new Date(today);
  sevenDays.setDate(sevenDays.getDate() + 7);

  const todayStr = today.toISOString().split("T")[0]!;
  const sevenDaysStr = sevenDays.toISOString().split("T")[0]!;

  const { data: children, error: childError } = await supabase
    .from("children")
    .select("id, date_of_birth")
    .eq("is_active", true);

  if (childError) throw new ApiError(childError.message, 500);
  if (!children || children.length === 0) return 0;

  const { data: records } = await supabase
    .from("child_vaccine_records")
    .select("child_id, vaccine_id, dose_number, administered_on");

  const recordsByChild = groupRecordsByChild(records as RecordRow[] | null);

  const { data: rules } = await supabase
    .from("immunization_schedule_rules")
    .select("vaccine_id, dose_number, recommended_age_days, minimum_interval_days, grace_period_days, is_mandatory");

  if (!rules || rules.length === 0) return 0;

  const engineRules: EngineRule[] = rules.map((r) => ({
    vaccine_id: r.vaccine_id,
    dose_number: r.dose_number,
    recommended_age_days: r.recommended_age_days,
    minimum_interval_days: r.minimum_interval_days,
    grace_period_days: r.grace_period_days,
    is_mandatory: r.is_mandatory,
  }));

  const { data: existing } = await supabase
    .from("reminders")
    .select("child_id, vaccine_id, due_date, reminder_type")
    .eq("reminder_type", "upcoming");

  const existingSet = new Set<string>();
  if (existing) {
    for (const e of existing) {
      existingSet.add(`${e.child_id}-${e.vaccine_id}-${e.due_date}`);
    }
  }

  const remindersToCreate: {
    child_id: string;
    vaccine_id: string;
    due_date: string;
    reminder_type: "upcoming";
    channel: "push";
    payload: Record<string, unknown>;
  }[] = [];

  for (const child of children as ChildRow[]) {
    const doses = computeScheduleForChild({
      dateOfBirth: child.date_of_birth,
      rules: engineRules,
      records: recordsByChild.get(child.id) ?? [],
      asOf: today,
    });

    for (const dose of doses) {
      if (dose.status === "given") continue;
      // Coming due within the next 7 days (engine due_date is interval-aware).
      if (dose.due_date < todayStr || dose.due_date > sevenDaysStr) continue;
      if (existingSet.has(`${child.id}-${dose.vaccine_id}-${dose.due_date}`)) continue;

      remindersToCreate.push({
        child_id: child.id,
        vaccine_id: dose.vaccine_id,
        due_date: dose.due_date,
        reminder_type: "upcoming",
        channel: "push",
        payload: {
          dose_number: dose.dose_number,
          recommended_age_days: dose.recommended_age_days,
        },
      });
    }
  }

  if (remindersToCreate.length === 0) return 0;

  const { error: insertError } = await supabase
    .from("reminders")
    .insert(remindersToCreate);

  if (insertError) throw new ApiError(insertError.message, 500);
  return remindersToCreate.length;
}

export async function generateMissedReminders(): Promise<number> {
  const now = new Date();

  const { data: children, error: childError } = await supabase
    .from("children")
    .select("id, date_of_birth")
    .eq("is_active", true);

  if (childError) throw new ApiError(childError.message, 500);
  if (!children || children.length === 0) return 0;

  const { data: records } = await supabase
    .from("child_vaccine_records")
    .select("child_id, vaccine_id, dose_number, administered_on");

  const recordsByChild = groupRecordsByChild(records as RecordRow[] | null);

  const { data: rules } = await supabase
    .from("immunization_schedule_rules")
    .select("vaccine_id, dose_number, recommended_age_days, minimum_interval_days, grace_period_days, is_mandatory");

  if (!rules || rules.length === 0) return 0;

  const engineRules: EngineRule[] = rules.map((r) => ({
    vaccine_id: r.vaccine_id,
    dose_number: r.dose_number,
    recommended_age_days: r.recommended_age_days,
    minimum_interval_days: r.minimum_interval_days,
    grace_period_days: r.grace_period_days,
    is_mandatory: r.is_mandatory,
  }));

  const { data: existing } = await supabase
    .from("reminders")
    .select("child_id, vaccine_id, reminder_type")
    .eq("reminder_type", "missed");

  const existingSet = new Set<string>();
  if (existing) {
    for (const e of existing) {
      existingSet.add(`${e.child_id}-${e.vaccine_id}`);
    }
  }

  const remindersToCreate: {
    child_id: string;
    vaccine_id: string;
    due_date: string;
    reminder_type: "missed";
    channel: "push";
    payload: Record<string, unknown>;
  }[] = [];

  const todayMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

  for (const child of children as ChildRow[]) {
    const doses = computeScheduleForChild({
      dateOfBirth: child.date_of_birth,
      rules: engineRules,
      records: recordsByChild.get(child.id) ?? [],
      asOf: now,
    });

    for (const dose of doses) {
      if (!dose.is_overdue) continue;
      if (existingSet.has(`${child.id}-${dose.vaccine_id}`)) continue;

      // Days past the grace window (due_date + grace_period_days).
      const graceEndMs = new Date(`${dose.due_date}T00:00:00.000Z`).getTime() +
        dose.grace_period_days * 24 * 60 * 60 * 1000;
      const daysOverdue = Math.floor((todayMs - graceEndMs) / (24 * 60 * 60 * 1000));

      remindersToCreate.push({
        child_id: child.id,
        vaccine_id: dose.vaccine_id,
        due_date: dose.due_date,
        reminder_type: "missed",
        channel: "push",
        payload: {
          dose_number: dose.dose_number,
          recommended_age_days: dose.recommended_age_days,
          days_overdue: daysOverdue,
        },
      });
    }
  }

  if (remindersToCreate.length === 0) return 0;

  const { error: insertError } = await supabase
    .from("reminders")
    .insert(remindersToCreate);

  if (insertError) throw new ApiError(insertError.message, 500);
  return remindersToCreate.length;
}
