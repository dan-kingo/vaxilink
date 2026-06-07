import { create } from "zustand"
import type { AuthSession, AuthProfile, AuthData } from "@/types/api"

type AuthState = {
  session: AuthSession | null
  profile: AuthProfile | null
  userEmail: string
  isAuthenticated: boolean
  isLoading: boolean
  onboardingDone: boolean
}

type AuthActions = {
  setSession: (session: AuthSession | null) => void
  setProfile: (profile: AuthProfile | null) => void
  setLoading: (isLoading: boolean) => void
  setOnboardingDone: (done: boolean) => void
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

  setSession: (session) => set({ session, isAuthenticated: !!session }),
  setProfile: (profile) => set({ profile }),
  setLoading: (isLoading) => set({ isLoading }),
  setOnboardingDone: (onboardingDone) => set({ onboardingDone }),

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
    }),
}))
