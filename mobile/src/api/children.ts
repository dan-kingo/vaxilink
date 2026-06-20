import { client } from "./client"
import type { ApiSuccess, PaginatedResponse } from "@/types/api"

export type Child = {
  id: string
  caregiver_profile_id: string | null
  household_id: string | null
  region_id?: string
  zone_id?: string
  woreda_id?: string
  kebele_id?: string
  first_name: string
  last_name: string | null
  sex: "male" | "female" | "other"
  date_of_birth: string
  photo_url: string | null
  is_active: boolean
  created_at?: string
  updated_at?: string
}

export type ChildCreate = {
  caregiver_profile_id?: string | null
  household_id?: string | null
  region_id: string
  zone_id: string
  woreda_id: string
  kebele_id: string
  first_name: string
  last_name?: string | null
  sex: "male" | "female" | "other"
  date_of_birth: string
  photo_url?: string | null
}

export function getMyChildren() {
  return client.get<ApiSuccess<Child[]>>("/children/me")
}

/** Area-scoped paginated list — used by HEWs to browse children in their kebele(s). */
export function listChildren(params: {
  page?: number
  limit?: number
  caregiver_profile_id?: string
  region_id?: string
  zone_id?: string
  woreda_id?: string
  kebele_id?: string
}) {
  return client.get<PaginatedResponse<Child>>("/children", { params })
}

export function getChild(id: string) {
  return client.get<ApiSuccess<Child>>(`/children/${id}`)
}

export function createChild(data: ChildCreate) {
  return client.post<ApiSuccess<Child>>("/children", data)
}

export type ChildUpdate = {
  first_name?: string
  last_name?: string | null
  photo_url?: string | null
}

export function updateChild(id: string, data: ChildUpdate) {
  return client.put<ApiSuccess<Child>>(`/children/${id}`, data)
}

export function uploadChildPhoto(childId: string, fileUri: string, mimeType?: string) {
  const formData = new FormData()
  const filename = fileUri.split("/").pop() ?? "photo.jpg"

  formData.append("photo", {
    uri: fileUri,
    name: filename,
    type: mimeType ?? "image/jpeg",
  } as unknown as Blob)

  return client.post<ApiSuccess<{ photo_url: string }>>(
    `/children/${childId}/photo`,
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
    },
  )
}
