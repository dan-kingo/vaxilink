import { create } from "zustand"
import type { AuthSession, AuthProfile } from "@/types/api"

type AuthState = {
  session: AuthSession | null
  profile: AuthProfile | null
  isAuthenticated: boolean
  isLoading: boolean
}

type AuthActions = {
  setSession: (session: AuthSession | null) => void
  setProfile: (profile: AuthProfile | null) => void
  setLoading: (isLoading: boolean) => void
  clear: () => void
}

export const useAuthStore = create<AuthState & AuthActions>((set) => ({
  session: null,
  profile: null,
  isAuthenticated: false,
  isLoading: true,

  setSession: (session) => set({ session, isAuthenticated: !!session }),
  setProfile: (profile) => set({ profile }),
  setLoading: (isLoading) => set({ isLoading }),
  clear: () =>
    set({
      session: null,
      profile: null,
      isAuthenticated: false,
      isLoading: false,
    }),
}))
