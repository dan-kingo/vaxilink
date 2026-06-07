import { client } from "./client"
import type { ApiSuccess } from "@/types/api"

export type Child = {
  id: string
  caregiver_profile_id: string | null
  first_name: string
  last_name: string | null
  sex: "male" | "female" | "other"
  date_of_birth: string
  photo_url: string | null
  is_active: boolean
}

export function getMyChildren() {
  return client.get<ApiSuccess<Child[]>>("/children/me")
}
