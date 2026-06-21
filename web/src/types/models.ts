// Domain models for admin-facing modules. Shapes mirror the backend module types.
import type { Role, PaginationParams } from "./api";

// --- Locations ---

export type Region = { id: string; code: string; name: string; is_active: boolean };
export type Zone = { id: string; region_id: string; code: string; name: string; is_active: boolean };
export type Woreda = { id: string; zone_id: string; code: string; name: string; is_active: boolean };
export type Kebele = { id: string; woreda_id: string; code: string; name: string; is_active: boolean };

// --- Profiles (admin user management) ---

export type Profile = {
  id: string;
  role: Role;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  region_id: string;
  zone_id: string;
  woreda_id: string;
  kebele_id: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type ProfileUpdate = {
  full_name?: string;
  phone?: string | null;
  avatar_url?: string | null;
  region_id?: string;
  zone_id?: string;
  woreda_id?: string;
  kebele_id?: string;
  // Admin-only fields (accepted by PATCH /profiles/:id):
  role?: Role;
  is_active?: boolean;
};

export type ListProfilesParams = PaginationParams & {
  role?: Role;
  is_active?: boolean;
  q?: string;
  region_id?: string;
  zone_id?: string;
  woreda_id?: string;
  kebele_id?: string;
};

// --- HEWs ---

export type HewProfile = {
  profile_id: string;
  employee_code: string;
  supervisor_name: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type HewProfileUpdate = {
  employee_code?: string;
  supervisor_name?: string | null;
  notes?: string | null;
};

export type HewKebeleAssignment = {
  id: string;
  hew_profile_id: string;
  kebele_id: string;
  is_primary: boolean;
  starts_on: string;
  ends_on: string | null;
  created_at: string;
  updated_at: string;
};

export type HewCaregiverAssignment = {
  id: string;
  hew_profile_id: string;
  caregiver_profile_id: string;
  assigned_by_profile_id: string | null;
  status: "active" | "inactive" | "transferred";
  assigned_at: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

// --- Caregivers ---

export type CaregiverProfile = {
  profile_id: string;
  household_id: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  preferred_language: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type CaregiverProfileUpdate = {
  household_id?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  preferred_language?: string | null;
  notes?: string | null;
};

// --- Children ---

export type Sex = "male" | "female" | "other";

export type Child = {
  id: string;
  caregiver_profile_id: string | null;
  household_id: string | null;
  region_id: string;
  zone_id: string;
  woreda_id: string;
  kebele_id: string;
  first_name: string;
  last_name: string | null;
  sex: Sex;
  date_of_birth: string;
  birth_facility_id: string | null;
  registration_source: "mobile" | "web" | "migration";
  photo_url: string | null;
  is_active: boolean;
  created_by_profile_id: string | null;
  created_at: string;
  updated_at: string;
};

export type ChildCreate = {
  caregiver_profile_id?: string | null;
  household_id?: string | null;
  region_id: string;
  zone_id: string;
  woreda_id: string;
  kebele_id: string;
  first_name: string;
  last_name?: string | null;
  sex: Sex;
  date_of_birth: string;
  birth_facility_id?: string | null;
  registration_source?: "mobile" | "web" | "migration";
  photo_url?: string | null;
};

export type ChildUpdate = {
  first_name?: string;
  last_name?: string | null;
  household_id?: string | null;
  photo_url?: string | null;
  is_active?: boolean;
};

export type ListChildrenParams = PaginationParams & {
  caregiver_profile_id?: string;
  region_id?: string;
  zone_id?: string;
  woreda_id?: string;
  kebele_id?: string;
};

// --- Households ---

export type Household = {
  id: string;
  household_code: string;
  region_id: string;
  zone_id: string;
  woreda_id: string;
  kebele_id: string;
  address_line: string | null;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
  updated_at: string;
};

export type HouseholdCreate = {
  household_code: string;
  region_id: string;
  zone_id: string;
  woreda_id: string;
  kebele_id: string;
  address_line?: string | null;
  latitude?: number | null;
  longitude?: number | null;
};

export type HouseholdUpdate = {
  household_code?: string;
  address_line?: string | null;
  latitude?: number | null;
  longitude?: number | null;
};

// --- Vaccines ---

export type Vaccine = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type VaccineCreate = {
  code: string;
  name: string;
  description?: string | null;
};

export type VaccineUpdate = {
  code?: string;
  name?: string;
  description?: string | null;
  is_active?: boolean;
};

// --- Schedule rules ---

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
  minimum_interval_days?: number;
  grace_period_days?: number;
  is_mandatory?: boolean;
  notes?: string | null;
};

export type ScheduleRuleUpdate = {
  recommended_age_days?: number;
  minimum_interval_days?: number;
  grace_period_days?: number;
  is_mandatory?: boolean;
  notes?: string | null;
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

// --- Clinics ---

export const AVAILABLE_SERVICES = [
  "vaccination",
  "child_immunization",
  "maternal_care",
  "health_education",
] as const;

export type AvailableService = (typeof AVAILABLE_SERVICES)[number];

export type WorkingTimeEntry = { day: string; open: string; close: string };

export type Clinic = {
  id: string;
  clinic_code: string;
  name: string;
  region: string;
  zone: string;
  woreda: string;
  facility_type: string | null;
  latitude: number | null;
  longitude: number | null;
  rating: number | null;
  address_line: string | null;
  working_time: WorkingTimeEntry[] | null;
  available_services: string[] | null;
  open_now: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  distance_km?: number;
};

export type ClinicCreate = {
  name: string;
  region: string;
  zone: string;
  woreda: string;
  facility_type?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  rating?: number | null;
  address_line?: string | null;
  working_time?: WorkingTimeEntry[] | null;
  available_services?: AvailableService[] | null;
};

export type ClinicUpdate = ClinicCreate & { is_active?: boolean };

// --- Educational content ---

export type ContentAudience = "caregiver" | "hew" | "admin" | "all";
export type ContentWorkflowStage = "draft" | "under_review" | "approved" | "published";

export type EducationalContent = {
  id: string;
  title: string;
  slug: string;
  body: string;
  short_description: string | null;
  category: string | null;
  language: string;
  audience: ContentAudience;
  is_published: boolean;
  workflow_status: ContentWorkflowStage;
  media_type: "image" | "audio" | "video" | null;
  media_url: string | null;
  thumbnail_url: string | null;
  views: number;
  engagement_rate: number;
  created_by_profile_id: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ContentVersion = {
  id: string;
  content_id: string;
  version_number: number;
  label: string;
  title: string;
  body: string;
  note: string | null;
  created_by_profile_id: string | null;
  created_at: string;
  created_by?: { full_name: string; role: string } | null;
};

export type ContentAttachment = {
  id: string;
  content_id: string;
  file_name: string;
  file_url: string;
  file_size: number;
  content_type: string | null;
  created_at: string;
};

export type ContentWorkflowEntry = {
  id: string;
  content_id: string;
  stage: ContentWorkflowStage;
  note: string | null;
  actor_profile_id: string | null;
  created_at: string;
  actor?: { full_name: string; role: string } | null;
};

export type EducationalContentDetail = EducationalContent & {
  attachments: ContentAttachment[];
  versions: ContentVersion[];
  workflow: ContentWorkflowEntry[];
};

export type ContentStats = {
  total: number;
  published: number;
  drafts: number;
  total_views: number;
  trends: {
    total: number | null;
    published: number | null;
    drafts: number | null;
    total_views: number | null;
  } | null;
  by_category: { category: string; count: number }[];
  top_performing: {
    id: string;
    title: string;
    thumbnail_url: string | null;
    views: number;
    engagement_rate: number;
  }[];
};

export type EducationalContentCreate = {
  title: string;
  slug: string;
  body: string;
  short_description?: string;
  category?: string;
  language?: string;
  audience?: ContentAudience;
  is_published?: boolean;
  thumbnail_url?: string;
};

export type EducationalContentUpdate = Partial<EducationalContentCreate> & {
  version_note?: string;
};

export type ListContentParams = PaginationParams & {
  audience?: ContentAudience;
  is_published?: boolean;
  category?: string;
  language?: string;
  search?: string;
  start_date?: string;
  end_date?: string;
};

export type ContentStatsParams = {
  start_date?: string;
  end_date?: string;
};

// --- Feedback ---

export type FeedbackStatus = "new" | "pending" | "in_progress" | "resolved";
export type FeedbackPriority = "high" | "medium" | "low";

export type FeedbackSubmitter = {
  id: string;
  full_name: string;
  role: string;
  avatar_url: string | null;
  email: string | null;
  location: {
    kebele: string | null;
    woreda: string | null;
    region: string | null;
  } | null;
};

export type Feedback = {
  id: string;
  reference: number;
  submitted_by_profile_id: string | null;
  category: string;
  subject: string;
  message: string;
  status: FeedbackStatus;
  priority: FeedbackPriority;
  resolution_notes: string | null;
  resolved_by_profile_id: string | null;
  resolved_at: string | null;
  escalated_at: string | null;
  created_at: string;
  updated_at: string;
};

export type FeedbackListItem = Feedback & {
  submitter: FeedbackSubmitter | null;
};

export type FeedbackMessage = {
  id: string;
  feedback_id: string;
  author_profile_id: string | null;
  type: "reply" | "system";
  body: string;
  created_at: string;
  author?: { full_name: string; role: string; avatar_url: string | null } | null;
};

export type FeedbackAttachment = {
  id: string;
  feedback_id: string;
  file_name: string;
  file_url: string;
  file_size: number;
  content_type: string | null;
  created_at: string;
};

export type FeedbackStatusHistory = {
  id: string;
  feedback_id: string;
  status: FeedbackStatus;
  note: string | null;
  changed_by_profile_id: string | null;
  created_at: string;
  changed_by?: { full_name: string; role: string } | null;
};

export type FeedbackDetail = Feedback & {
  submitter: FeedbackSubmitter | null;
  attachments: FeedbackAttachment[];
  messages: FeedbackMessage[];
  history: FeedbackStatusHistory[];
};

export type FeedbackStats = {
  total: number;
  resolved: number;
  pending: number;
  high_priority: number;
  trends: {
    total: number | null;
    resolved: number | null;
    pending: number | null;
    high_priority: number | null;
  } | null;
};

export type FeedbackResolve = {
  status?: FeedbackStatus;
  resolution_notes?: string | null;
};

export type ListFeedbackParams = PaginationParams & {
  status?: FeedbackStatus;
  category?: string;
  priority?: FeedbackPriority;
  q?: string;
  submitted_by?: string;
  start_date?: string;
  end_date?: string;
};

export type FeedbackStatsParams = {
  start_date?: string;
  end_date?: string;
};

// --- Notifications (admin Notifications Center) ---

export type NotificationCategory = "coverage" | "zero_dose" | "feedback" | "system";
export type NotificationPriority = "high" | "medium" | "low";

export type Notification = {
  id: string;
  profile_id: string;
  category: NotificationCategory;
  priority: NotificationPriority;
  title: string;
  body: string;
  data: Record<string, unknown>;
  is_read: boolean;
  is_resolved: boolean;
  read_at: string | null;
  resolved_at: string | null;
  created_at: string;
};

export type NotificationReadFilter = "all" | "read" | "unread";
export type NotificationResolvedFilter = "all" | "resolved" | "unresolved";
export type NotificationSort = "newest" | "oldest" | "priority";

export type ListNotificationsParams = PaginationParams & {
  category?: NotificationCategory;
  priority?: NotificationPriority;
  read?: NotificationReadFilter;
  resolved?: NotificationResolvedFilter;
  sort?: NotificationSort;
  start_date?: string;
  end_date?: string;
};

export type NotificationStats = {
  total: number;
  unread: number;
  high_priority: number;
  resolved: number;
  categories: {
    all: number;
    coverage: number;
    zero_dose: number;
    feedback: number;
    system: number;
  };
};

export type NotificationStatsParams = {
  start_date?: string;
  end_date?: string;
};

// --- Reminders ---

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
  child?: { first_name: string; last_name: string | null } | null;
};

export type ReminderCreate = {
  child_id: string;
  vaccine_id?: string | null;
  due_date: string;
  reminder_type: "upcoming" | "missed" | "follow_up";
  channel?: "push" | "sms" | "email";
  payload?: Record<string, unknown>;
};

export type ReminderUpdate = {
  status?: "pending" | "sent" | "failed" | "cancelled";
  sent_at?: string | null;
  payload?: Record<string, unknown>;
};

// --- Follow-ups ---

export type FollowUp = {
  id: string;
  child_id: string;
  hew_profile_id: string | null;
  scheduled_for: string;
  status: "planned" | "completed" | "missed" | "cancelled";
  priority_rank: number;
  notes: string | null;
  created_by_profile_id: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  child_name?: string;
  child_dob?: string;
};

export type FollowUpCreate = {
  child_id: string;
  hew_profile_id?: string | null;
  scheduled_for: string;
  priority_rank?: number;
  notes?: string | null;
};

export type FollowUpUpdate = {
  scheduled_for?: string;
  status?: "planned" | "completed" | "missed" | "cancelled";
  priority_rank?: number;
  notes?: string | null;
  completed_at?: string | null;
};

// --- Home visits ---

export type HomeVisit = {
  id: string;
  hew_profile_id: string;
  child_id: string | null;
  household_id: string | null;
  scheduled_for: string;
  visit_purpose: string;
  status: "planned" | "completed" | "missed" | "cancelled";
  notes: string | null;
  latitude: number | null;
  longitude: number | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type HomeVisitCreate = {
  child_id?: string | null;
  household_id?: string | null;
  scheduled_for: string;
  visit_purpose: string;
  notes?: string | null;
  latitude?: number | null;
  longitude?: number | null;
};

export type HomeVisitUpdate = {
  scheduled_for?: string;
  visit_purpose?: string;
  status?: "planned" | "completed" | "missed" | "cancelled";
  notes?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  completed_at?: string | null;
};

// --- Child vaccine records ---

export type ChildVaccineRecord = {
  id: string;
  child_id: string;
  vaccine_id: string;
  dose_number: number;
  administered_on: string;
  recorded_by_profile_id: string | null;
  facility_id: string | null;
  batch_number: string | null;
  notes: string | null;
  source: "offline" | "web" | "sync";
  created_at: string;
  updated_at: string;
};

export type ChildVaccineRecordCreate = {
  vaccine_id: string;
  dose_number: number;
  administered_on: string;
  facility_id?: string | null;
  batch_number?: string | null;
  notes?: string | null;
  source?: "offline" | "web" | "sync";
};

// --- Analytics ---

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

export type AreaLevel = "region" | "zone" | "woreda" | "kebele";

export type CoverageStats = {
  area_id: string;
  area_name: string;
  area_level: AreaLevel;
  total_children: number;
  vaccinated_children: number;
  coverage_percentage: number;
  fully_vaccinated: number;
  zero_dose_children: number;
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

export type HeatmapPoint = {
  area_id: string;
  area_name: string;
  latitude: number;
  longitude: number;
  zero_dose_count: number;
  total_children: number;
};

export type DateRangeParams = {
  start_date?: string;
  end_date?: string;
};

export type CoverageParams = DateRangeParams & { level?: AreaLevel; parent_id?: string };

export type ZeroDoseParams = PaginationParams & DateRangeParams & {
  region_id?: string;
  zone_id?: string;
  woreda_id?: string;
  kebele_id?: string;
};

export type DefaulterParams = PaginationParams & DateRangeParams & {
  region_id?: string;
  zone_id?: string;
  woreda_id?: string;
};

export type HeatmapParams = DateRangeParams & {
  region_id?: string;
  zone_id?: string;
  woreda_id?: string;
};

export type CoverageTrendPoint = {
  month: string;
  coverage: number;
};

export type CoverageTrendParams = DateRangeParams & {
  period?: "monthly" | "quarterly" | "yearly";
  region_id?: string;
  zone_id?: string;
  woreda_id?: string;
};

export type ActivityParams = DateRangeParams & {
  limit?: number;
};
