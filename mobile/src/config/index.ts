import Constants from "expo-constants"

const extra = Constants.expoConfig?.extra ?? {}

// Resolution order:
//   1. EXPO_PUBLIC_API_URL — injected at build time (set per EAS profile in
//      eas.json, or via a local .env for `expo start`).
//   2. expoConfig.extra.apiUrl — optional override baked into app config.
//   3. LAN fallback — only for local development against a dev machine.
export const config = {
  apiUrl:
    process.env.EXPO_PUBLIC_API_URL ??
    extra.apiUrl ??
    "http://192.168.0.178:5000",
  appName: "VaxiLink",
} as const;
