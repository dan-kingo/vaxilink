import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import type { Reminder, ReminderCreate, ReminderUpdate, ReminderWithChild } from "../types/reminders.types.js";

const supabase = getSupabaseClient();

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
    .select("child_id, vaccine_id, dose_number");

  const givenMap = new Map<string, Set<number>>();
  if (records) {
    for (const r of records) {
      if (!givenMap.has(r.child_id)) {
        givenMap.set(r.child_id, new Set());
      }
      givenMap.get(r.child_id)!.add(r.dose_number);
    }
  }

  const { data: rules } = await supabase
    .from("immunization_schedule_rules")
    .select("vaccine_id, dose_number, recommended_age_days");

  if (!rules) return 0;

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

  for (const child of children) {
    const dob = new Date(child.date_of_birth);
    const ageDays = Math.floor(
      (today.getTime() - dob.getTime()) / (1000 * 60 * 60 * 24),
    );

    const givenDoses = givenMap.get(child.id) ?? new Set();

    for (const rule of rules) {
      if (givenDoses.has(rule.dose_number)) continue;

      const dueDate = new Date(dob);
      dueDate.setDate(dueDate.getDate() + rule.recommended_age_days);
      const dueDateStr = dueDate.toISOString().split("T")[0]!;

      if (dueDateStr < todayStr || dueDateStr > sevenDaysStr) continue;
      if (existingSet.has(`${child.id}-${rule.vaccine_id}-${dueDateStr}`)) continue;

      remindersToCreate.push({
        child_id: child.id,
        vaccine_id: rule.vaccine_id,
        due_date: dueDateStr,
        reminder_type: "upcoming",
        channel: "push",
        payload: {
          dose_number: rule.dose_number,
          recommended_age_days: rule.recommended_age_days,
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
  const today = new Date().toISOString().split("T")[0];

  const { data: children, error: childError } = await supabase
    .from("children")
    .select("id, date_of_birth")
    .eq("is_active", true);

  if (childError) throw new ApiError(childError.message, 500);
  if (!children || children.length === 0) return 0;

  const { data: records } = await supabase
    .from("child_vaccine_records")
    .select("child_id, vaccine_id, dose_number");

  const givenMap = new Map<string, Set<number>>();
  if (records) {
    for (const r of records) {
      if (!givenMap.has(r.child_id)) {
        givenMap.set(r.child_id, new Set());
      }
      givenMap.get(r.child_id)!.add(r.dose_number);
    }
  }

  const { data: rules } = await supabase
    .from("immunization_schedule_rules")
    .select("vaccine_id, dose_number, recommended_age_days, grace_period_days");

  if (!rules) return 0;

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

  for (const child of children) {
    const dob = new Date(child.date_of_birth);
    const ageDays = Math.floor(
      (new Date().getTime() - dob.getTime()) / (1000 * 60 * 60 * 24),
    );

    const givenDoses = givenMap.get(child.id) ?? new Set();

    for (const rule of rules) {
      if (givenDoses.has(rule.dose_number)) continue;

      const ageAtDue = rule.recommended_age_days;
      const graceEnd = ageAtDue + (rule.grace_period_days ?? 0);

      if (ageDays > graceEnd) {
        if (existingSet.has(`${child.id}-${rule.vaccine_id}`)) continue;

        const dueDate = new Date(dob);
        dueDate.setDate(dueDate.getDate() + rule.recommended_age_days);
        const dueDateStr = dueDate.toISOString().split("T")[0]!;

        remindersToCreate.push({
          child_id: child.id,
          vaccine_id: rule.vaccine_id,
          due_date: dueDateStr,
          reminder_type: "missed",
          channel: "push",
          payload: {
            dose_number: rule.dose_number,
            recommended_age_days: rule.recommended_age_days,
            days_overdue: ageDays - graceEnd,
          },
        });
      }
    }
  }

  if (remindersToCreate.length === 0) return 0;

  const { error: insertError } = await supabase
    .from("reminders")
    .insert(remindersToCreate);

  if (insertError) throw new ApiError(insertError.message, 500);
  return remindersToCreate.length;
}
