React Native Maps + OpenStreetMap (recommended)

This project uses `react-native-maps` for rendering maps with OpenStreetMap tiles. All Google Maps configuration (API keys, URLs, fallback links) has been removed.

Steps

1. Install the library (run in `mobile/`):

```bash
# with npm
npm install react-native-maps

# If using Expo prebuild (bare/native) run:
npx expo prebuild
```

2. No API keys required for OpenStreetMap tiles.

The `find-clinics` screen uses a `UrlTile` with the OSM tile server, for example:

```tsx
import MapView, { UrlTile } from "react-native-maps";

<MapView
  style={{ flex: 1 }}
  initialRegion={{
    latitude,
    longitude,
    latitudeDelta: 0.06,
    longitudeDelta: 0.06,
  }}
>
  <UrlTile
    urlTemplate="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
    maximumZ={19}
    tileSize={256}
  />
  {/* Markers... */}
</MapView>;
```

3. Tile usage policy

OpenStreetMap's tile servers are community-run and not intended for heavy production traffic. For production, use a paid tile provider (Mapbox, MapTiler, Thunderforest) or host your own tiles.

4. Permissions

Continue using `expo-location` to request runtime location permissions. If you prebuild, ensure Android `ACCESS_FINE_LOCATION` and iOS location usage descriptions are set.

5. Web

`react-native-maps` has limited web support. For web builds use a conditional fallback (e.g., embed a Leaflet map or static tile image).

If you'd like I can run `npm install` in the `mobile` folder and prebuild the native project; tell me to proceed and I'll run those commands.
