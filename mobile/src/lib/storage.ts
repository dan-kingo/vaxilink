import * as SecureStore from "expo-secure-store"
import AsyncStorage from "@react-native-async-storage/async-storage"

const SECURE_KEYS = {
  ACCESS_TOKEN: "access_token",
  REFRESH_TOKEN: "refresh_token",
} as const

const ASYNC_KEYS = {
  PROFILE: "cached_profile",
  ONBOARDING_DONE: "onboarding_done",
} as const

export const secureStorage = {
  async getAccessToken() {
    return SecureStore.getItemAsync(SECURE_KEYS.ACCESS_TOKEN)
  },
  async setAccessToken(token: string) {
    return SecureStore.setItemAsync(SECURE_KEYS.ACCESS_TOKEN, token)
  },
  async getRefreshToken() {
    return SecureStore.getItemAsync(SECURE_KEYS.REFRESH_TOKEN)
  },
  async setRefreshToken(token: string) {
    return SecureStore.setItemAsync(SECURE_KEYS.REFRESH_TOKEN, token)
  },
  async clearTokens() {
    await Promise.all([
      SecureStore.deleteItemAsync(SECURE_KEYS.ACCESS_TOKEN),
      SecureStore.deleteItemAsync(SECURE_KEYS.REFRESH_TOKEN),
    ])
  },
}

export const asyncStorage = {
  async getProfile<T = unknown>() {
    const raw = await AsyncStorage.getItem(ASYNC_KEYS.PROFILE)
    return raw ? (JSON.parse(raw) as T) : null
  },
  async setProfile(data: unknown) {
    return AsyncStorage.setItem(ASYNC_KEYS.PROFILE, JSON.stringify(data))
  },
  async removeProfile() {
    return AsyncStorage.removeItem(ASYNC_KEYS.PROFILE)
  },
  async getOnboardingDone() {
    const raw = await AsyncStorage.getItem(ASYNC_KEYS.ONBOARDING_DONE)
    return raw === "true"
  },
  async setOnboardingDone() {
    return AsyncStorage.setItem(ASYNC_KEYS.ONBOARDING_DONE, "true")
  },
  async clear() {
    const keys = Object.values(ASYNC_KEYS)
    return AsyncStorage.multiRemove(keys)
  },
}
