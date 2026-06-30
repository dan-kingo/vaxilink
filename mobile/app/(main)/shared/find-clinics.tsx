import React, { useEffect, useState, useRef, useMemo } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  Animated,
  Dimensions,
  Platform,
  ScrollView,
} from "react-native";
import * as Location from "expo-location";
import { ensureLocationPermission } from "@/lib/permissions";
import { useNearbyClinics } from "@/hooks/useNearbyClinics";
import { useTranslation } from "react-i18next";
import { ScreenWrapper } from "@/components/layout";
import { colors, spacing } from "@/constants/theme";
import {
  MapPin,
  Search,
  Star,
  X,
  ChevronRight,
  Navigation,
} from "lucide-react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { OSM_RASTER_STYLE, boundsFromCoords, type LngLat } from "@/lib/osmMapStyle";

let MapView: any, Camera: any, MarkerView: any, UserLocation: any;
if (Platform.OS !== "web") {
  try {
    const maps = require("@maplibre/maplibre-react-native");
    MapView = maps.MapView;
    Camera = maps.Camera;
    MarkerView = maps.MarkerView;
    UserLocation = maps.UserLocation;
  } catch (error) {
    console.warn("Failed to load @maplibre/maplibre-react-native on native:", error);
    MapView = Camera = MarkerView = UserLocation = null;
  }
} else {
  MapView = Camera = MarkerView = UserLocation = null;
}

function WebMap({
  location,
  clinics,
  onMarkerPress,
}: {
  location: { lat: number; lon: number } | null;
  clinics: any[];
  onMarkerPress: (clinic: any) => void;
}) {
  const [htmlContent, setHtmlContent] = useState("");

  useEffect(() => {
    const userLoc = location ? JSON.stringify(location) : "null";
    const clinicsJson = JSON.stringify(clinics);
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <style>
          html, body, #map {
            width: 100%;
            height: 100%;
            margin: 0;
            padding: 0;
            background-color: #f3f4f6;
          }
          .leaflet-control-attribution { display: none !important; }
          .clinic-marker {
            background: #2588EB;
            width: 28px;
            height: 28px;
            border-radius: 50%;
            border: 3px solid #fff;
            box-shadow: 0 2px 6px rgba(0,0,0,0.3);
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
          }
          .clinic-marker-inner {
            color: #fff;
            font-size: 14px;
            font-weight: bold;
            line-height: 1;
          }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          const userLoc = ${userLoc};
          const clinics = ${clinicsJson};

          const map = L.map('map', {
            zoomControl: false,
          });

          L.control.zoom({
            position: 'bottomright'
          }).addTo(map);

          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19
          }).addTo(map);

          if (userLoc) {
            map.setView([userLoc.lat, userLoc.lon], 13);
            const userIcon = L.divIcon({
              className: '',
              html: '<div style="background:#2588EB;width:18px;height:18px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>',
              iconSize: [24, 24],
              iconAnchor: [12, 12],
            });
            L.marker([userLoc.lat, userLoc.lon], { icon: userIcon }).addTo(map).bindPopup('You are here');
          } else {
            map.setView([9.0192, 38.7468], 12);
          }

          const markers = [];
          clinics.forEach(c => {
            if (c.latitude && c.longitude) {
              const icon = L.divIcon({
                className: '',
                html: '<div class="clinic-marker"><span class="clinic-marker-inner">+</span></div>',
                iconSize: [34, 34],
                iconAnchor: [17, 17],
              });
              const marker = L.marker([c.latitude, c.longitude], { icon }).addTo(map);
              marker.on('click', () => {
                window.parent.postMessage({ type: 'CLINIC_SELECTED', clinicId: c.id }, '*');
              });
              markers.push(marker);
            }
          });

          // Fit bounds if clinics exist
          if (markers.length > 0 && userLoc) {
            const userLatLng = L.latLng(userLoc.lat, userLoc.lon);
            const group = L.featureGroup([userLatLng, ...markers.map(m => m.getLatLng())]);
            map.fitBounds(group.getBounds().pad(0.15));
          }
        </script>
      </body>
      </html>
    `;
    setHtmlContent(html);
  }, [location, clinics]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === "CLINIC_SELECTED") {
        const found = clinics.find((c) => c.id === event.data.clinicId);
        if (found) {
          onMarkerPress(found);
        }
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [clinics, onMarkerPress]);

  return (
    <iframe
      srcDoc={htmlContent}
      style={{ width: "100%", height: "100%", border: "none" }}
      title="Clinics Map"
    />
  );
}

const SERVICES = [
  { key: "vaccination", label: "Vaccination" },
  { key: "child_immunization", label: "Child Immunization" },
  { key: "maternal_care", label: "Maternal Care" },
  { key: "health_education", label: "Health Education" },
];

const DRAWER_HEIGHT = 300;

function StarRating({ rating }: { rating: number }) {
  const fullStars = Math.floor(rating);
  const hasHalf = rating - fullStars >= 0.5;
  const emptyStars = 5 - fullStars - (hasHalf ? 1 : 0);

  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
      {Array.from({ length: fullStars }).map((_, i) => (
        <Star key={`full-${i}`} size={14} color="#F59E0B" fill="#F59E0B" />
      ))}
      {hasHalf && (
        <View style={{ position: "relative" }}>
          <Star size={14} color="#D1D5DB" />
          <View style={{ position: "absolute", overflow: "hidden", width: 7 }}>
            <Star size={14} color="#F59E0B" fill="#F59E0B" />
          </View>
        </View>
      )}
      {Array.from({ length: emptyStars }).map((_, i) => (
        <Star key={`empty-${i}`} size={14} color="#D1D5DB" />
      ))}
      <Text style={{ fontSize: 12, color: colors.gray[500], marginLeft: 4 }}>
        {rating.toFixed(1)}
      </Text>
    </View>
  );
}

function MapShimmer() {
  const shimmerAnim = useRef(new Animated.Value(0)).current;
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(shimmerAnim, {
        toValue: 1,
        duration: 1300,
        useNativeDriver: true,
      }),
    );
    animation.start();
    return () => animation.stop();
  }, [shimmerAnim]);

  const translateX = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-Math.max(width * 0.42, 200), Math.max(width * 0.42, 200)],
  });

  return (
    <View
      style={{ flex: 1, backgroundColor: colors.gray[100], overflow: "hidden" }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      <Animated.View
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: 0,
          width: Math.max(width * 0.42, 200),
          backgroundColor: "rgba(255,255,255,0.6)",
          transform: [{ translateX }, { skewX: "-18deg" }],
        }}
      />
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <View
          style={{
            width: 60,
            height: 60,
            borderRadius: 30,
            backgroundColor: colors.gray[200],
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <MapPin size={32} color={colors.gray[400]} />
        </View>
        <View
          style={{
            width: 130,
            height: 12,
            borderRadius: 6,
            backgroundColor: colors.gray[200],
            marginTop: 16,
          }}
        />
      </View>
    </View>
  );
}

function formatDistance(km: number | undefined | null, t: (key: string, opts?: Record<string, unknown>) => string): string {
  if (km === null || km === undefined) return "";
  if (km < 1) return t("findClinics.metersAway", { distance: Math.round(km * 1000) });
  return t("findClinics.kmAway", { distance: km.toFixed(1) });
}

export default function FindClinicsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [query, setQuery] = useState("");
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [location, setLocation] = useState<{ lat: number; lon: number } | null>(
    null,
  );
  const [selectedClinic, setSelectedClinic] = useState<any | null>(null);
  const drawerAnim = useRef(new Animated.Value(0)).current;
  const cameraRef = useRef<any>(null);

  useEffect(() => {
    (async () => {
      const granted = await ensureLocationPermission();
      if (!granted) return;
      const loc = await Location.getCurrentPositionAsync({});
      setLocation({ lat: loc.coords.latitude, lon: loc.coords.longitude });
    })();
  }, []);

  const isFiltered = query.trim().length > 0 || selectedServices.length > 0;
  const nearbyQuery = useNearbyClinics(
    location?.lat,
    location?.lon,
    10,
    isFiltered ? 50 : 5,
    selectedServices,
    query,
  );
  const clinics = nearbyQuery.data ?? [];

  useEffect(() => {
    Animated.timing(drawerAnim, {
      toValue: selectedClinic ? 1 : 0,
      duration: 240,
      useNativeDriver: true,
    }).start();
  }, [selectedClinic]);

  const toggleService = (key: string) => {
    setSelectedServices((prev) =>
      prev.includes(key) ? prev.filter((s) => s !== key) : [...prev, key],
    );
  };

  useEffect(() => {
    if (clinics.length > 0 && cameraRef.current) {
      // MapLibre coordinates are [longitude, latitude].
      const coords: LngLat[] = clinics
        .filter((c: any) => c.latitude && c.longitude)
        .map((c: any) => [c.longitude, c.latitude] as LngLat);
      if (location) {
        coords.push([location.lon, location.lat]);
      }
      const bounds = boundsFromCoords(coords);
      if (bounds) {
        cameraRef.current.fitBounds(bounds.ne, bounds.sw, 80, 500);
      }
    }
  }, [clinics, location]);

  const onMarkerPress = (clinic: any) => {
    setSelectedClinic(clinic);
  };

  const closeDrawer = () => setSelectedClinic(null);

  const drawerTranslate = drawerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [DRAWER_HEIGHT, 0],
  });

  // MapLibre camera center is [longitude, latitude].
  const mapCenter = useMemo<LngLat | undefined>(
    () => (location ? [location.lon, location.lat] : undefined),
    [location],
  );

  return (
    <ScreenWrapper style={{ paddingTop: 0, paddingBottom: 0 }}>
      <View style={{ flex: 1 }}>
        {/* Map */}
        <View style={{ flex: 1 }}>
          {Platform.OS === "web" ? (
            <WebMap
              location={location}
              clinics={clinics}
              onMarkerPress={onMarkerPress}
            />
          ) : !MapView ? (
            <View
              style={{
                flex: 1,
                backgroundColor: colors.gray[50],
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MapPin size={40} color={colors.gray[300]} />
              <Text
                style={{
                  color: colors.gray[500],
                  marginTop: 8,
                  fontSize: 14,
                }}
              >
                {t("findClinics.mapUnavailable")}
              </Text>
            </View>
          ) : location && mapCenter ? (
            <MapView style={{ flex: 1 }} mapStyle={OSM_RASTER_STYLE}>
              <Camera
                ref={cameraRef}
                defaultSettings={{ centerCoordinate: mapCenter, zoomLevel: 11 }}
              />
              <UserLocation visible />
              {clinics
                .filter((c: any) => c.latitude && c.longitude)
                .map((c: any) => (
                  <MarkerView
                    key={c.id}
                    coordinate={[c.longitude, c.latitude]}
                  >
                    <Pressable onPress={() => onMarkerPress(c)}>
                      <View
                        style={{
                          backgroundColor: colors.primary,
                          width: 36,
                          height: 36,
                          borderRadius: 18,
                          borderWidth: 3,
                          borderColor: "#fff",
                          alignItems: "center",
                          justifyContent: "center",
                          shadowColor: "#000",
                          shadowOffset: { width: 0, height: 2 },
                          shadowOpacity: 0.3,
                          shadowRadius: 4,
                          elevation: 5,
                        }}
                      >
                        <MapPin size={18} color="#fff" fill="#fff" />
                      </View>
                    </Pressable>
                  </MarkerView>
                ))}
            </MapView>
          ) : (
            <MapShimmer />
          )}
        </View>

        {/* Search overlay */}
        <View
          style={{
            position: "absolute",
            top: insets.top + 8,
            left: 16,
            right: 16,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: "#fff",
              borderRadius: 12,
              paddingHorizontal: 14,
              height: 46,
              borderWidth: 1,
              borderColor: colors.gray[200],
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.08,
              shadowRadius: 8,
              elevation: 3,
            }}
          >
            <Search size={18} color={colors.gray[400]} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={t("findClinics.searchPlaceholder") ?? "Search clinics..."}
              placeholderTextColor={colors.gray[400]}
              style={{
                flex: 1,
                height: 44,
                marginLeft: 10,
                fontSize: 15,
                color: colors.gray[800],
              }}
            />
            {query.length > 0 && (
              <Pressable onPress={() => setQuery("")} hitSlop={8}>
                <X size={18} color={colors.gray[400]} />
              </Pressable>
            )}
          </View>
        </View>

        {/* Filter chips */}
        <View
          style={{
            position: "absolute",
            top: insets.top + 62,
            left: 16,
            right: 16,
          }}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}
          >
            {SERVICES.map((s) => {
              const active = selectedServices.includes(s.key);
              return (
                <Pressable
                  key={s.key}
                  onPress={() => toggleService(s.key)}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 7,
                    borderRadius: 20,
                    backgroundColor: active ? colors.primary : "#fff",
                    borderWidth: 1,
                    borderColor: active ? colors.primary : colors.gray[200],
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: 0.06,
                    shadowRadius: 4,
                    elevation: active ? 2 : 0,
                  }}
                >
                  <Text
                    style={{
                      color: active ? "#fff" : colors.gray[700],
                      fontWeight: "600",
                      fontSize: 13,
                    }}
                  >
                    {s.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* No results overlay */}
        {location &&
          !nearbyQuery.isLoading &&
          clinics.length === 0 && (
            <View
              style={{
                position: "absolute",
                top: insets.top + 110,
                left: 16,
                right: 16,
                backgroundColor: "#fff",
                borderRadius: 12,
                padding: 16,
                alignItems: "center",
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.08,
                shadowRadius: 8,
                elevation: 3,
              }}
            >
              <MapPin size={24} color={colors.gray[300]} />
              <Text
                style={{
                  color: colors.gray[500],
                  fontSize: 14,
                  marginTop: 6,
                }}
              >
                {query || selectedServices.length > 0
                  ? t("findClinics.noResults")
                  : t("findClinics.noClinicsNearby")}
              </Text>
            </View>
          )}
      </View>

      {/* Bottom drawer */}
      <Animated.View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          transform: [{ translateY: drawerTranslate }],
          height: DRAWER_HEIGHT,
          backgroundColor: "#fff",
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.1,
          shadowRadius: 12,
          elevation: 10,
        }}
      >
        {selectedClinic ? (
          <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 20, paddingBottom: insets.bottom + 20 }}>
            {/* Handle */}
            <View
              style={{
                alignSelf: "center",
                width: 36,
                height: 4,
                borderRadius: 2,
                backgroundColor: colors.gray[300],
                marginBottom: 16,
              }}
            />

            {/* Header row: name + close */}
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "flex-start",
              }}
            >
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: "700",
                  color: colors.heading,
                  flex: 1,
                  marginRight: 8,
                }}
                numberOfLines={2}
              >
                {selectedClinic.name}
              </Text>
              <Pressable onPress={closeDrawer} hitSlop={8}>
                <X size={20} color={colors.gray[400]} />
              </Pressable>
            </View>

            {/* Address + Distance */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginTop: 4,
                gap: 6,
              }}
            >
              <Navigation size={14} color={colors.gray[400]} />
              {selectedClinic.distance_km !== undefined &&
                selectedClinic.distance_km !== null && (
                  <Text
                    style={{
                      fontSize: 13,
                      color: colors.primary,
                      fontWeight: "600",
                    }}
                  >
                    {formatDistance(selectedClinic.distance_km, t)}
                  </Text>
                )}
              <Text
                style={{
                  fontSize: 13,
                  color: colors.gray[500],
                  flex: 1,
                }}
                numberOfLines={1}
              >
                {selectedClinic.address_line ?? selectedClinic.region}
              </Text>
            </View>

            {/* Open/Closed status */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginTop: 12,
                gap: 6,
              }}
            >
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: selectedClinic.open_now
                    ? colors.success
                    : colors.danger,
                }}
              />
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "600",
                  color: selectedClinic.open_now
                    ? colors.success
                    : colors.danger,
                }}
              >
                {selectedClinic.open_now
                  ? t("findClinics.openNow")
                  : t("findClinics.closed")}
              </Text>
            </View>

            {/* Rating */}
            {selectedClinic.rating != null && (
              <View style={{ marginTop: 8 }}>
                <StarRating rating={selectedClinic.rating} />
              </View>
            )}

            {/* Service tags */}
            {(selectedClinic.available_services ?? []).length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginTop: 12 }}
                contentContainerStyle={{ gap: 6 }}
              >
                {(selectedClinic.available_services as string[]).map(
                  (service: string) => (
                    <View
                      key={service}
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 0,
                        paddingTop: 16,
                        borderRadius: 999,
                        backgroundColor: "#E8F0FE",
                        borderWidth: 1,
                        borderColor: "#D0E4F7",
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          color: "#1A6BB8",
                          fontWeight: "600",
                        }}
                      >
                        {service.replace(/_/g, " ")}
                      </Text>
                    </View>
                  ),
                )}
              </ScrollView>
            )}

            {/* View details button */}
            <Pressable
              onPress={() =>
                router.push(
                  `/(main)/shared/clinic-details?id=${selectedClinic.id}${location ? `&lat=${location.lat}&lon=${location.lon}` : ""}`,
                )
              }
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                backgroundColor: colors.primary,
                borderRadius: 12,
                paddingVertical: 12,
                paddingHorizontal: 16,
                marginTop: 16,
              }}
            >
              <Text
                style={{
                  color: "#fff",
                  fontWeight: "600",
                  fontSize: 15,
                }}
              >
                {t("findClinics.viewDetails")}
              </Text>
              <ChevronRight size={18} color="#fff" />
            </Pressable>
          </View>
        ) : (
          <View
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <MapPin size={24} color={colors.gray[300]} />
            <Text
              style={{
                color: colors.gray[500],
                fontSize: 14,
                marginTop: 8,
              }}
            >
              {t("findClinics.selectMarker") ??
                "Tap a clinic on the map to view details"}
            </Text>
          </View>
        )}
      </Animated.View>
    </ScreenWrapper>
  );
}
