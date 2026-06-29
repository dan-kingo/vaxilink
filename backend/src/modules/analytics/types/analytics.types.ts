export type OverviewStats = {
  total_children: number;
  active_children: number;
  total_vaccine_records: number;
  zero_dose_children: number;
  pending_upcoming_reminders: number;
  pending_missed_reminders: number;
  total_hews: number;
  total_caregivers: number;
};

export type CoverageStats = {
  area_id: string;
  area_name: string;
  area_level: "region" | "zone" | "woreda" | "kebele";
  total_children: number;
  vaccinated_children: number;
  coverage_percentage: number;
  fully_vaccinated: number;
  zero_dose_children: number;
};

export type AreaCoverageParams = {
  level: "region" | "zone" | "woreda" | "kebele";
  parent_id?: string | undefined;
};

export type ZeroDoseChild = {
  id: string;
  first_name: string;
  last_name: string | null;
  sex: string;
  date_of_birth: string;
  age_months: number;
  caregiver_name: string | null;
  caregiver_phone: string | null;
  kebele_name: string | null;
  woreda_name: string | null;
  zone_name: string | null;
  region_name: string | null;
};

export type ZeroDoseParams = {
  page: number;
  limit: number;
  region_id?: string | undefined;
  zone_id?: string | undefined;
  woreda_id?: string | undefined;
  kebele_id?: string | undefined;
  kebele_ids?: string[] | undefined;
};

export type DefaulterChild = {
  id: string;
  first_name: string;
  last_name: string | null;
  date_of_birth: string;
  age_months: number;
  missed_vaccine: string;
  missed_dose_number: number;
  days_overdue: number;
  caregiver_name: string | null;
  caregiver_phone: string | null;
  kebele_name: string | null;
  woreda_name: string | null;
};

export type DefaulterParams = {
  page: number;
  limit: number;
  region_id?: string | undefined;
  zone_id?: string | undefined;
  woreda_id?: string | undefined;
  kebele_ids?: string[] | undefined;
};

export type CoverageTrendItem = {
  month: string;
  coverage: number;
};

export type ActivityItem = {
  id: string;
  title: string;
  detail: string;
  time: string;
  tone: "primary" | "success" | "warning" | "destructive";
  icon: "child" | "hew" | "coverage" | "alert";
};
