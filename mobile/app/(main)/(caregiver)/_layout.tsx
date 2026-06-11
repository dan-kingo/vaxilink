import { useEffect } from "react"
import { Stack, router, useSegments } from "expo-router"
import { useAuthStore } from "@/store/authStore"

export default function CaregiverLayout() {
  const profile = useAuthStore((s) => s.profile)
  const caregiverOnboardingDone = useAuthStore((s) => s.caregiverOnboardingDone)
  const onboardingVerified = useAuthStore((s) => s.onboardingVerified)
  const segments = useSegments()

  const isOnboardingRoute =
    segments.includes("onboarding") ||
    segments.includes("household") ||
    segments.includes("emergency-contact") ||
    segments.includes("photo")

  useEffect(() => {
    // Only redirect once we've confirmed against the backend that this caregiver
    // has no household yet — never force a returning (or offline) user to onboard.
    if (
      profile?.role === "caregiver" &&
      onboardingVerified &&
      !caregiverOnboardingDone &&
      !isOnboardingRoute
    ) {
      router.replace("/(main)/(caregiver)/onboarding/household")
    }
  }, [profile, caregiverOnboardingDone, onboardingVerified, isOnboardingRoute])

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="add-child" />
      <Stack.Screen name="child-detail" />
      <Stack.Screen name="onboarding" />
    </Stack>
  )
}
