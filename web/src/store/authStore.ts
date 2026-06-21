import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { AuthData, AuthProfile, AuthSession, AuthUser } from "@/types/api";
import { clearAuthCookie, setAuthCookie } from "@/lib/auth-cookie";

type AuthState = {
  user: AuthUser | null;
  profile: AuthProfile | null;
  session: AuthSession | null;
  hasHydrated: boolean;
  // Derived helpers
  isAuthenticated: () => boolean;
  isAdmin: () => boolean;
  // Mutations
  setAuth: (data: AuthData) => void;
  setSession: (session: AuthSession) => void;
  setProfile: (profile: AuthProfile) => void;
  clear: () => void;
  setHasHydrated: (value: boolean) => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      profile: null,
      session: null,
      hasHydrated: false,

      isAuthenticated: () => !!get().session?.accessToken,
      isAdmin: () => get().profile?.role === "admin",

      setAuth: (data) =>
        set({ user: data.user, profile: data.profile, session: data.session }),
      setSession: (session) => set({ session }),
      setProfile: (profile) => set({ profile }),
      clear: () => {
        clearAuthCookie();
        set({ user: null, profile: null, session: null });
      },
      setHasHydrated: (value) => set({ hasHydrated: value }),
    }),
    {
      name: "vaxilink-admin-auth",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        profile: state.profile,
        session: state.session,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
        // Re-sync the middleware presence cookie for a returning admin whose
        // localStorage session persisted but whose cookie lapsed.
        if (state?.session?.accessToken && state.profile?.role === "admin") {
          setAuthCookie(state.profile.role);
        }
      },
    },
  ),
);
