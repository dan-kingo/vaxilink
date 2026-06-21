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
  sex: "male" | "female" | "other";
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
  caregiver_profile_id?: string | null | undefined;
  household_id?: string | null | undefined;
  region_id: string;
  zone_id: string;
  woreda_id: string;
  kebele_id: string;
  first_name: string;
  last_name?: string | null | undefined;
  sex: "male" | "female" | "other";
  date_of_birth: string;
  birth_facility_id?: string | null | undefined;
  registration_source?: "mobile" | "web" | "migration" | undefined;
  photo_url?: string | null | undefined;
};

export type ChildUpdate = {
  first_name?: string | undefined;
  last_name?: string | null | undefined;
  household_id?: string | null | undefined;
  photo_url?: string | null | undefined;
  is_active?: boolean | undefined;
  caregiver_profile_id?: string | undefined;
};
