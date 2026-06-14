// Shared API envelope types — mirror the backend's consistent response format.

export type ApiSuccess<T = unknown> = {
  success: true;
  data: T;
};

export type ApiError = {
  success: false;
  error: string;
  details?: { field: string; message: string }[];
};

export type ApiResponse<T = unknown> = ApiSuccess<T> | ApiError;

export type PaginatedData<T> = {
  data: T[];
  total: number;
  page: number;
  limit: number;
};

export type MessageResponse = { message: string };

// Common list query params used across paginated admin endpoints.
export type PaginationParams = {
  page?: number;
  limit?: number;
};

export type Role = "caregiver" | "hew" | "admin";

// --- Auth ---

export type AuthSession = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: string;
};

export type AuthProfile = {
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
};

export type AuthUser = {
  id: string;
  email: string;
};

export type AuthData = {
  user: AuthUser;
  profile: AuthProfile;
  session: AuthSession;
  emailConfirmationRequired?: boolean;
  message?: string;
};
