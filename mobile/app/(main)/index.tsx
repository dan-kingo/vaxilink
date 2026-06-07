import { Redirect } from "expo-router"
import { useAuthStore } from "@/store/authStore"

export default function MainIndex() {
  const profile = useAuthStore((s) => s.profile)

  if (profile?.role === "caregiver") {
    return <Redirect href="/(main)/(caregiver)" />
  }

  if (profile?.role === "hew") {
    return <Redirect href="/(main)/(hew)" />
  }

  // Fallback if role is missing or not matched
  return null
}
