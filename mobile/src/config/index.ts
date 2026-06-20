import Constants from "expo-constants"

const extra = Constants.expoConfig?.extra ?? {}

export const config = {
  apiUrl: extra.apiUrl ?? "http://192.168.0.178:5000",
  appName: "VaxiLink",
} as const;
