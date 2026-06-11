import { useEffect } from "react"
import { useAuthStore } from "@/store/authStore"
import { loadSession, clearSession } from "@/services/sessionService"
import { syncCaregiverOnboarding } from "@/services/onboardingService"
import { asyncStorage } from "@/lib/storage"

export function useBootstrap() {
  const { hydrate, setLoading, setOnboardingDone, setCaregiverOnboardingDone, clear } = useAuthStore()

  useEffect(() => {
    let mounted = true

    async function bootstrap() {
      const [sessionData, onboardingDone, caregiverOnboardingDone] = await Promise.all([
        loadSession(),
        asyncStorage.getOnboardingDone(),
        asyncStorage.getCaregiverOnboardingDone(),
      ])

      if (!mounted) return

      setOnboardingDone(onboardingDone)
      setCaregiverOnboardingDone(caregiverOnboardingDone)

      if (sessionData.accessToken && sessionData.refreshToken && sessionData.profile) {
        hydrate({
          user: { id: sessionData.profile.id, email: "" },
          profile: sessionData.profile,
          session: {
            accessToken: sessionData.accessToken,
            refreshToken: sessionData.refreshToken,
            expiresIn: 0,
            tokenType: "bearer",
          },
        })
        // Re-check onboarding against the backend (the local flag may be stale
        // on a fresh install / new device). Stays a no-op when offline.
        if (mounted) await syncCaregiverOnboarding()
      } else {
        await clearSession()
        clear()
      }
    }

    bootstrap()

    return () => {
      mounted = false
    }
  }, [hydrate, setLoading, setOnboardingDone, setCaregiverOnboardingDone, clear])
}
