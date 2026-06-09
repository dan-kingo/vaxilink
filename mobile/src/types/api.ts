export type ApiSuccess<T = unknown> = {
  success: true
  data: T
}

export type ApiError = {
  success: false
  error: string
  details?: { field: string; message: string }[]
}

export type ApiResponse<T = unknown> = ApiSuccess<T> | ApiError

export type PaginatedData<T> = {
  data: T[]
  total: number
  page: number
  limit: number
}

export type PaginatedResponse<T> = ApiSuccess<PaginatedData<T>>

export type MessageResponse = ApiSuccess<{ message: string }>

export type AuthSession = {
  accessToken: string
  refreshToken: string
  expiresIn: number
  tokenType: string
}

export type AuthProfile = {
  id: string
  role: "caregiver" | "hew" | "admin"
  full_name: string
  phone: string | null
  avatar_url: string | null
  region_id: string
  zone_id: string
  woreda_id: string
  kebele_id: string
  is_active: boolean
}

export type AuthData = {
  user: {
    id: string
    email: string
  }
  profile: AuthProfile
  session: AuthSession
  emailConfirmationRequired?: boolean
  message?: string
}
