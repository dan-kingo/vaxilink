/** The three application roles. Single source of truth for role-typed APIs. */
export type UserRole = "caregiver" | "hew" | "admin";

export type AuthProfile = {
  id: string;
  role: UserRole;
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
