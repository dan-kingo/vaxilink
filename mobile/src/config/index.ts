import Constants from "expo-constants"

const extra = Constants.expoConfig?.extra ?? {}

export const config = {
  apiUrl: extra.apiUrl ?? "http://192.168.1.10:5000",
  appName: "VaxiLink",
} as const;
