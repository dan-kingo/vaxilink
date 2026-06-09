import { secureStorage, asyncStorage } from "@/lib/storage"
import type { AuthSession, AuthProfile } from "@/types/api"

type CachedCredentials = {
  email: string
  password: string
}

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

export async function persistCredentials(email: string, password: string) {
  await secureStorage.setCredentials({ email, password })
}

export async function loadCredentials(): Promise<CachedCredentials | null> {
  return secureStorage.getCredentials()
}

export async function clearCredentials() {
  await secureStorage.clearCredentials()
}
