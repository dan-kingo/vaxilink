import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"
import AsyncStorage from "@react-native-async-storage/async-storage"

export type NotificationPreferences = {
  vaccinationReminders: boolean
  missedVaccinationAlerts: boolean
  educationalTips: boolean
  generalUpdates: boolean
}

export type PrivacyPreferences = {
  shareUsageData: boolean
  saveOfflineRecords: boolean
}

type PreferencesState = {
  notifications: NotificationPreferences
  privacy: PrivacyPreferences
  setNotificationPreference: <K extends keyof NotificationPreferences>(
    key: K,
    value: boolean,
  ) => void
  setPrivacyPreference: <K extends keyof PrivacyPreferences>(
    key: K,
    value: boolean,
  ) => void
  resetPreferences: () => void
}

const defaultNotificationPreferences: NotificationPreferences = {
  vaccinationReminders: true,
  missedVaccinationAlerts: true,
  educationalTips: false,
  generalUpdates: true,
}

const defaultPrivacyPreferences: PrivacyPreferences = {
  shareUsageData: false,
  saveOfflineRecords: true,
}

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      notifications: { ...defaultNotificationPreferences },
      privacy: { ...defaultPrivacyPreferences },

      setNotificationPreference: (key, value) =>
        set((state) => ({
          notifications: { ...state.notifications, [key]: value },
        })),

      setPrivacyPreference: (key, value) =>
        set((state) => ({
          privacy: { ...state.privacy, [key]: value },
        })),

      resetPreferences: () =>
        set({
          notifications: { ...defaultNotificationPreferences },
          privacy: { ...defaultPrivacyPreferences },
        }),
    }),
    {
      name: "vaxilink-preferences",
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
)
