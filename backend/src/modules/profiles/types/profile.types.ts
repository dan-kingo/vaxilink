export type Profile = {
  id: string;
  role: "caregiver" | "hew" | "admin";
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
  full_name?: string | undefined;
  phone?: string | null | undefined;
  avatar_url?: string | null | undefined;
  region_id?: string | undefined;
  zone_id?: string | undefined;
  woreda_id?: string | undefined;
  kebele_id?: string | undefined;
};
