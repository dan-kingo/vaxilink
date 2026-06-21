import {
  getDueReminders,
  generateUpcomingReminders,
  generateMissedReminders,
  updateReminder,
} from "../../modules/reminders/services/reminders.service.js";
import { sendPushToProfile } from "./push.service.js";
import { sendInAppNotification } from "./in-app.service.js";
import { getSupabaseClient } from "../../database/index.js";

let intervalHandle: ReturnType<typeof setInterval> | null = null;

/** Max delivery attempts before a reminder is parked as permanently failed. */
const MAX_DELIVERY_ATTEMPTS = 5;

/** Active HEW profile ids assigned to a kebele (used when no caregiver exists). */
async function getKebeleHewProfileIds(kebeleId: string): Promise<string[]> {
  const supabase = getSupabaseClient();
  const { data } = await supabase
    .from("hew_kebele_assignments")
    .select("hew_profile_id")
    .eq("kebele_id", kebeleId)
    .is("ends_on", null);
  return (data ?? []).map((row) => row.hew_profile_id as string);
}

/**
 * Records a failed delivery: increments the attempt counter and either parks the
 * reminder back in `pending` with an exponential-backoff window (retried by a
 * later worker tick) or marks it `failed` once attempts are exhausted.
 */
async function recordDeliveryFailure(
  reminderId: string,
  payload: Record<string, unknown>,
  attempts: number,
): Promise<void> {
  const nextAttempt = attempts + 1;
  if (nextAttempt >= MAX_DELIVERY_ATTEMPTS) {
    await updateReminder(reminderId, {
      status: "failed",
      payload: { ...payload, delivery_attempts: nextAttempt },
    });
    return;
  }

  // Backoff in minutes: 2, 4, 8, 16 … capped at 60.
  const delayMinutes = Math.min(60, 2 ** nextAttempt);
  const nextAttemptAt = new Date(Date.now() + delayMinutes * 60 * 1000).toISOString();
  await updateReminder(reminderId, {
    status: "pending",
    payload: { ...payload, delivery_attempts: nextAttempt, next_attempt_at: nextAttemptAt },
  });
}

async function processDueReminders(): Promise<void> {
  try {
    const reminders = await getDueReminders();
    const nowMs = Date.now();

    for (const reminder of reminders) {
      const payload = (reminder.payload as Record<string, unknown> | null) ?? {};
      const attempts = (payload.delivery_attempts as number | undefined) ?? 0;

      // Honour the backoff window set by a previous failed attempt.
      const nextAttemptAt = payload.next_attempt_at as string | undefined;
      if (nextAttemptAt && new Date(nextAttemptAt).getTime() > nowMs) continue;

      try {
        const supabase = getSupabaseClient();

        const { data: child } = await supabase
          .from("children")
          .select("first_name, last_name, caregiver_profile_id, kebele_id")
          .eq("id", reminder.child_id)
          .maybeSingle();

        if (!child) {
          await updateReminder(reminder.id, { status: "cancelled" });
          continue;
        }

        const childName = `${child.first_name} ${child.last_name ?? ""}`.trim();

        let title: string;
        let body: string;

        if (reminder.reminder_type === "upcoming") {
          title = "Upcoming Vaccination";
          body = `${childName} has a vaccination due on ${reminder.due_date}. Please visit your nearest clinic.`;
        } else if (reminder.reminder_type === "missed") {
          title = "Missed Vaccination";
          body = `${childName} has missed a scheduled vaccination. Please schedule a visit as soon as possible.`;
        } else {
          title = "Follow-up Visit";
          body = `${childName} has a follow-up visit scheduled. Please check the details.`;
        }

        const notificationData = {
          reminder_id: reminder.id,
          child_id: reminder.child_id,
          vaccine_id: reminder.vaccine_id,
          reminder_type: reminder.reminder_type,
          due_date: reminder.due_date,
          ...payload,
        };

        // Build the recipient set: the caregiver when one is linked, plus the
        // HEW(s) assigned to the child's kebele. Unlinked / zero-dose / overdue
        // children would otherwise reach no one — now they alert the field HEW.
        const recipientIds = new Set<string>();
        if (child.caregiver_profile_id) recipientIds.add(child.caregiver_profile_id);
        if (!child.caregiver_profile_id || reminder.reminder_type === "missed") {
          const hewIds = await getKebeleHewProfileIds(child.kebele_id as string);
          for (const hewId of hewIds) recipientIds.add(hewId);
        }

        let delivered = 0;
        for (const recipientId of recipientIds) {
          await sendPushToProfile(recipientId, { title, body, data: notificationData });
          await sendInAppNotification(recipientId, { title, body, data: notificationData });
          delivered += 1;
        }

        if (delivered === 0) {
          // No caregiver and no assigned HEW: nothing we can do, park as failed
          // (retrying won't conjure a recipient).
          await updateReminder(reminder.id, {
            status: "failed",
            payload: { ...payload, delivery_attempts: attempts, no_recipient: true },
          });
          continue;
        }

        await updateReminder(reminder.id, {
          status: "sent",
          sent_at: new Date().toISOString(),
          payload: { ...payload, delivery_attempts: attempts, recipients: delivered },
        });
      } catch {
        await recordDeliveryFailure(reminder.id, payload, attempts);
      }
    }
  } catch {
    // log and continue
  }
}

async function generateReminders(): Promise<void> {
  try {
    await generateUpcomingReminders();
    await generateMissedReminders();
  } catch {
    // log and continue
  }
}

export function startReminderWorker(): void {
  // Generate reminders every hour
  generateReminders();

  // Process due reminders every 5 minutes
  processDueReminders();

  intervalHandle = setInterval(() => {
    generateReminders();
  }, 60 * 60 * 1000);

  setInterval(() => {
    processDueReminders();
  }, 5 * 60 * 1000);
}

export function stopReminderWorker(): void {
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
  }
}
