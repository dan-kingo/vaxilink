import Constants from "expo-constants"

const extra = Constants.expoConfig?.extra ?? {}

export const config = {
  apiUrl: extra.apiUrl ?? "http://10.14.214.157:5000",
  appName: "VaxiLink",
} as const;
