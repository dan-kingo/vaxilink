export type AuthProfile = {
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
};

export type AuthSessionPayload = {
  accessToken: string;
  refreshToken: string;
  expiresIn?: number;
  tokenType?: string;
};
