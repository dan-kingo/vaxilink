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

export type CaregiverProfileCreate = {
  profile_id: string;
  household_id?: string | null | undefined;
  emergency_contact_name?: string | null | undefined;
  emergency_contact_phone?: string | null | undefined;
  preferred_language?: string | null | undefined;
  notes?: string | null | undefined;
};

export type CaregiverProfileUpdate = {
  household_id?: string | null | undefined;
  emergency_contact_name?: string | null | undefined;
  emergency_contact_phone?: string | null | undefined;
  preferred_language?: string | null | undefined;
  notes?: string | null | undefined;
};
