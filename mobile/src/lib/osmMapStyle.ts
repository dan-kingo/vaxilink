/**
 * Keyless OpenStreetMap raster style for MapLibre.
 *
 * MapLibre renders vector tiles by default, but we use a plain raster source pointing
 * at the public OSM tile server so the map works with NO API key and NO Google billing
 * account (the reason we migrated off react-native-maps). Shared by the Find Clinics and
 * household-onboarding map screens.
 */
export const OSM_RASTER_STYLE = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      maxzoom: 19,
      attribution: "© OpenStreetMap contributors",
    },
  },
  layers: [
    {
      id: "osm",
      type: "raster",
      source: "osm",
    },
  ],
} as const

/** A `[longitude, latitude]` pair (GeoJSON / MapLibre coordinate order). */
export type LngLat = [number, number]

/**
 * Compute the north-east and south-west corners of the bounding box that contains all
 * the given `[lng, lat]` coordinates. Feed the result to MapLibre's `Camera.fitBounds`,
 * which expects `(ne, sw)`.
 */
export function boundsFromCoords(coords: LngLat[]): { ne: LngLat; sw: LngLat } | null {
  if (coords.length === 0) return null

  let minLng = coords[0][0]
  let maxLng = coords[0][0]
  let minLat = coords[0][1]
  let maxLat = coords[0][1]

  for (const [lng, lat] of coords) {
    if (lng < minLng) minLng = lng
    if (lng > maxLng) maxLng = lng
    if (lat < minLat) minLat = lat
    if (lat > maxLat) maxLat = lat
  }

  return {
    ne: [maxLng, maxLat],
    sw: [minLng, minLat],
  }
}
