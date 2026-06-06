import Constants from "expo-constants"

const extra = Constants.expoConfig?.extra ?? {}

export const config = {
  apiUrl: extra.apiUrl ?? "http://localhost:5000",
  appName: "VaxiLink",
} as const
