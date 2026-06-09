export type Reminder = {
  id: string;
  child_id: string;
  vaccine_id: string | null;
  due_date: string;
  reminder_type: "upcoming" | "missed" | "follow_up";
  channel: "push" | "sms" | "email";
  status: "pending" | "sent" | "failed" | "cancelled";
  scheduled_at: string;
  sent_at: string | null;
  payload: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type ReminderCreate = {
  child_id: string;
  vaccine_id?: string | null | undefined;
  due_date: string;
  reminder_type: "upcoming" | "missed" | "follow_up";
  channel?: "push" | "sms" | "email" | undefined;
  payload?: Record<string, unknown> | undefined;
};

export type ReminderUpdate = {
  status?: "pending" | "sent" | "failed" | "cancelled" | undefined;
  sent_at?: string | null | undefined;
  payload?: Record<string, unknown> | undefined;
};

export type ReminderWithChild = Reminder & {
  child: {
    first_name: string;
    last_name: string | null;
  } | null;
};
