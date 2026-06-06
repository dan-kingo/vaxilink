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

async function processDueReminders(): Promise<void> {
  try {
    const reminders = await getDueReminders();

    for (const reminder of reminders) {
      try {
        const supabase = getSupabaseClient();

        const { data: child } = await supabase
          .from("children")
          .select("first_name, last_name, caregiver_profile_id")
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
          ...(reminder.payload as Record<string, unknown>),
        };

        if (child.caregiver_profile_id) {
          await sendPushToProfile(child.caregiver_profile_id, {
            title,
            body,
            data: notificationData,
          });

          await sendInAppNotification(child.caregiver_profile_id, {
            title,
            body,
            data: notificationData,
          });
        }

        await updateReminder(reminder.id, {
          status: "sent",
          sent_at: new Date().toISOString(),
        });
      } catch {
        await updateReminder(reminder.id, { status: "failed" });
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
