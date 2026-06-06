import { useEffect } from "react"
import { useAuthStore } from "@/store/authStore"
import { loadSession, clearSession } from "@/services/sessionService"

export function useBootstrap() {
  const { hydrate, setLoading, clear } = useAuthStore()

  useEffect(() => {
    let mounted = true

    async function bootstrap() {
      const { accessToken, refreshToken, profile } = await loadSession()

      if (!mounted) return

      if (accessToken && refreshToken && profile) {
        hydrate({
          user: { id: profile.id, email: "" },
          profile,
          session: { accessToken, refreshToken, expiresIn: 0, tokenType: "bearer" },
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
  }, [hydrate, setLoading, clear])
}
