import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type LanguageCode = "en-US" | "am-ET" | "om-ET" | "ti-ET";

export type NotificationChannels = {
  email: boolean;
  inApp: boolean;
  sms: boolean;
};

type PreferencesState = {
  language: LanguageCode;
  timezone: string;
  notifications: NotificationChannels;
  twoFactorEnabled: boolean;
  setLanguage: (language: LanguageCode) => void;
  setTimezone: (timezone: string) => void;
  setNotification: (channel: keyof NotificationChannels, value: boolean) => void;
  setTwoFactor: (value: boolean) => void;
};

/**
 * Client-only admin preferences. These settings have no backend yet, so they are
 * persisted to localStorage and applied locally (theme is handled separately by
 * next-themes). This keeps the Settings page fully interactive without an API.
 */
export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      language: "en-US",
      timezone: "Africa/Addis_Ababa",
      notifications: { email: true, inApp: true, sms: false },
      twoFactorEnabled: true,
      setLanguage: (language) => set({ language }),
      setTimezone: (timezone) => set({ timezone }),
      setNotification: (channel, value) =>
        set((state) => ({
          notifications: { ...state.notifications, [channel]: value },
        })),
      setTwoFactor: (value) => set({ twoFactorEnabled: value }),
    }),
    {
      name: "vaxilink-admin-preferences",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
