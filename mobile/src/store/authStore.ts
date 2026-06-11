import { create } from "zustand"
import type { AuthSession, AuthProfile, AuthData } from "@/types/api"

type AuthState = {
  session: AuthSession | null
  profile: AuthProfile | null
  userEmail: string
  isAuthenticated: boolean
  isLoading: boolean
  onboardingDone: boolean
  caregiverOnboardingDone: boolean
  // True once caregiverOnboardingDone has been verified against the backend
  // this session. The onboarding gate only redirects when this is true, so a
  // returning user is never force-onboarded before we've checked the server.
  onboardingVerified: boolean
}

type AuthActions = {
  setSession: (session: AuthSession | null) => void
  setProfile: (profile: AuthProfile | null) => void
  setLoading: (isLoading: boolean) => void
  setOnboardingDone: (done: boolean) => void
  setCaregiverOnboardingDone: (done: boolean) => void
  setOnboardingVerified: (verified: boolean) => void
  hydrate: (data: AuthData) => void
  clear: () => void
}

export const useAuthStore = create<AuthState & AuthActions>((set) => ({
  session: null,
  profile: null,
  userEmail: "",
  isAuthenticated: false,
  isLoading: true,
  onboardingDone: false,
  caregiverOnboardingDone: false,
  onboardingVerified: false,

  setSession: (session) => set({ session, isAuthenticated: !!session }),
  setProfile: (profile) => set({ profile }),
  setLoading: (isLoading) => set({ isLoading }),
  setOnboardingDone: (onboardingDone) => set({ onboardingDone }),
  setCaregiverOnboardingDone: (caregiverOnboardingDone) => set({ caregiverOnboardingDone }),
  setOnboardingVerified: (onboardingVerified) => set({ onboardingVerified }),

  hydrate: (data) =>
    set({
      session: data.session,
      profile: data.profile,
      userEmail: data.user?.email ?? "",
      isAuthenticated: true,
      isLoading: false,
    }),

  clear: () =>
    set({
      session: null,
      profile: null,
      userEmail: "",
      isAuthenticated: false,
      isLoading: false,
      onboardingVerified: false,
    }),
}))
