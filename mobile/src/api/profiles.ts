import { client } from "./client"
import type { ApiResponse, AuthProfile } from "@/types/api"

export function getMyProfile() {
  return client.get<ApiResponse<AuthProfile>>("/profiles/me")
}
