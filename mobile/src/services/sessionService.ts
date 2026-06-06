import { secureStorage, asyncStorage } from "@/lib/storage"
import type { AuthSession, AuthProfile } from "@/types/api"

export async function persistSession(session: AuthSession, profile: AuthProfile) {
  await Promise.all([
    secureStorage.setAccessToken(session.accessToken),
    secureStorage.setRefreshToken(session.refreshToken),
    asyncStorage.setProfile(profile),
  ])
}

export async function loadSession(): Promise<{
  accessToken: string | null
  refreshToken: string | null
  profile: AuthProfile | null
}> {
  const [accessToken, refreshToken, profile] = await Promise.all([
    secureStorage.getAccessToken(),
    secureStorage.getRefreshToken(),
    asyncStorage.getProfile<AuthProfile>(),
  ])
  return { accessToken, refreshToken, profile }
}

export async function clearSession() {
  await Promise.all([
    secureStorage.clearTokens(),
    asyncStorage.removeProfile(),
  ])
}
