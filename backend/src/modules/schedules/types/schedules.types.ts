export type ScheduleRule = {
  id: string;
  vaccine_id: string;
  dose_number: number;
  recommended_age_days: number;
  minimum_interval_days: number;
  grace_period_days: number;
  is_mandatory: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type ScheduleRuleCreate = {
  vaccine_id: string;
  dose_number: number;
  recommended_age_days: number;
  minimum_interval_days?: number | undefined;
  grace_period_days?: number | undefined;
  is_mandatory?: boolean | undefined;
  notes?: string | null | undefined;
};

export type ScheduleRuleUpdate = {
  recommended_age_days?: number | undefined;
  minimum_interval_days?: number | undefined;
  grace_period_days?: number | undefined;
  is_mandatory?: boolean | undefined;
  notes?: string | null | undefined;
};

export type ComputedDose = {
  vaccine_id: string;
  vaccine_code: string;
  vaccine_name: string;
  dose_number: number;
  recommended_age_days: number;
  recommended_age_label: string;
  due_date: string;
  status: "given" | "due" | "upcoming";
  given_on: string | null;
  is_overdue: boolean;
};
