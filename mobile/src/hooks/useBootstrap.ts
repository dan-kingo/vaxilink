import { useEffect } from "react"
import { useAuthStore } from "@/store/authStore"
import { loadSession, clearSession } from "@/services/sessionService"
import { asyncStorage } from "@/lib/storage"

export function useBootstrap() {
  const { hydrate, setLoading, setOnboardingDone, clear } = useAuthStore()

  useEffect(() => {
    let mounted = true

    async function bootstrap() {
      const [sessionData, onboardingDone] = await Promise.all([
        loadSession(),
        asyncStorage.getOnboardingDone(),
      ])

      if (!mounted) return

      setOnboardingDone(onboardingDone)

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
      } else {
        await clearSession()
        clear()
      }
    }

    bootstrap()

    return () => {
      mounted = false
    }
  }, [hydrate, setLoading, setOnboardingDone, clear])
}
