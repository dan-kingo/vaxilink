React Native Maps setup (Expo)

1. Install the library (run in `mobile/`):

```bash
# with npm
npm install react-native-maps
# or with yarn
# yarn add react-native-maps

# If using Expo prebuild (bare/native) run:
npx expo prebuild
```

2. Provide Google Maps API keys in `app.json`:

- `expo.ios.config.googleMapsApiKey` = your iOS Google Maps API key
- `expo.android.config.googleMaps.apiKey` = your Android Google Maps API key

Fill the keys in `mobile/app.json` under the `config` sections.

3. For managed Expo apps (no prebuild) you can use `react-native-maps` with limited features on web and iOS; for full native Google maps support you must run `expo prebuild` and build native apps.

4. Android permission: the plugin adds required permissions, but ensure `ACCESS_FINE_LOCATION` is enabled in runtime; use `expo-location` as this project already does.

5. iOS: after prebuild, open the generated Xcode workspace and ensure the Google Maps SDK is present. Provide the API key in AppDelegate if needed.

6. Troubleshooting:

- If TypeScript still flags module not found, ensure `mobile/src/types/custom.d.ts` contains `declare module 'react-native-maps'` (already present).
- On web, react-native-maps is not fully supported; use conditional imports or a web fallback component.

If you want, I can run `npm install` in the `mobile` folder and prebuild changes; confirm and I'll proceed.
