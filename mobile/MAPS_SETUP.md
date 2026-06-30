MapLibre + OpenStreetMap

The mobile app renders maps with `@maplibre/maplibre-react-native` and a keyless
OpenStreetMap raster style. It does not use Google Maps, Google API keys, or
`react-native-maps`.

Native runtime

- Android/iOS APK builds use MapLibre through the Expo config plugin in
  `app.json`.
- Expo Go does not include this custom native module, so the native map can show
  as unavailable inside Expo Go. Test the map in a development build or the APK
  produced by EAS/prebuild.
- The current tile style is defined in `src/lib/osmMapStyle.ts`:

```ts
tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"]
```

Web runtime

The web fallback uses Leaflet with the same OpenStreetMap standard tile endpoint.

OpenStreetMap tile policy

OpenStreetMap standard tiles are community-run and require visible attribution.
They are suitable for development and light usage, but are not guaranteed for
high-traffic production apps. A production healthcare app should eventually use
a dedicated tile provider or self-hosted tiles, especially for reliability in
low-connectivity deployments.

Location permissions

Continue using `expo-location` for runtime location permission. Android
permissions and the Expo location plugin are already configured in `app.json`.
