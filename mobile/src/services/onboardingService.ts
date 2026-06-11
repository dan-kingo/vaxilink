import { getMyCaregiverProfile } from "@/api/profiles"
import { useAuthStore } from "@/store/authStore"
import { asyncStorage } from "@/lib/storage"

/**
 * Verifies caregiver onboarding completion against the backend.
 *
 * A caregiver is considered onboarded once their caregiver profile has a
 * household assigned (`caregiver_profiles.household_id`). That server-side
 * signal — not a device-local flag — is the source of truth, so a returning
 * user who already set up their household is never forced to onboard again
 * (e.g. after a reinstall, on a new device, or with cleared storage).
 *
 * The verified result is mirrored into the local onboarding flag so the gate
 * keeps working offline on the next launch. When the backend is unreachable we
 * leave the gate un-verified and keep whatever local flag was loaded, so we
 * never wrongly redirect a returning user into onboarding while offline.
 */
export async function syncCaregiverOnboarding(): Promise<void> {
  const { profile, setCaregiverOnboardingDone, setOnboardingVerified } =
    useAuthStore.getState()

  // Only caregivers go through household/caregiver onboarding.
  if (profile?.role !== "caregiver") {
    setCaregiverOnboardingDone(true)
    setOnboardingVerified(true)
    return
  }

  try {
    const res = await getMyCaregiverProfile()
    if (!res.data.success) {
      // Profile lookup failed server-side — treat as not onboarded but verified.
      setCaregiverOnboardingDone(false)
      setOnboardingVerified(true)
      return
    }

    const data = res.data.data as { household_id?: string | null } | undefined
    const done = !!data?.household_id

    setCaregiverOnboardingDone(done)
    setOnboardingVerified(true)

    if (done) {
      await asyncStorage.setCaregiverOnboardingDone()
    }
  } catch {
    // Backend unreachable (offline, timeout, etc.). Keep the local flag that
    // bootstrap already loaded and leave the gate un-verified.
  }
}
