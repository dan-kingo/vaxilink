export type HewProfile = {
  profile_id: string;
  employee_code: string;
  supervisor_name: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type HewProfileCreate = {
  profile_id: string;
  employee_code: string;
  supervisor_name?: string | null | undefined;
  notes?: string | null | undefined;
};

export type HewProfileUpdate = {
  employee_code?: string | undefined;
  supervisor_name?: string | null | undefined;
  notes?: string | null | undefined;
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

export type HewKebeleAssignmentCreate = {
  hew_profile_id?: string | undefined;
  kebele_id: string;
  is_primary?: boolean | undefined;
  starts_on?: string | undefined;
  ends_on?: string | null | undefined;
};

export type HewKebeleAssignmentUpdate = {
  is_primary?: boolean | undefined;
  ends_on?: string | null | undefined;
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

export type HewCaregiverAssignmentCreate = {
  hew_profile_id?: string | undefined;
  caregiver_profile_id: string;
  assigned_by_profile_id?: string | null | undefined;
  notes?: string | null | undefined;
};

export type HewCaregiverAssignmentUpdate = {
  status?: "active" | "inactive" | "transferred" | undefined;
  notes?: string | null | undefined;
};
