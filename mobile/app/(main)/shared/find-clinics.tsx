import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  Image,
  FlatList,
  Animated,
  Dimensions,
  Platform,
} from "react-native";
import * as Location from "expo-location";
import { useNearbyClinics } from "@/hooks/useNearbyClinics";
import { useTranslation } from "react-i18next";
import { ScreenWrapper } from "@/components/layout";
import { colors } from "@/constants/theme";

let MapView: any, Marker: any, UrlTile: any;
if (Platform.OS !== "web") {
  try {
    const maps = require("react-native-maps");
    MapView = maps.default || maps;
    Marker = maps.Marker;
    UrlTile = maps.UrlTile;
  } catch (error) {
    console.warn("Failed to load react-native-maps on native:", error);
    MapView = Marker = UrlTile = null;
  }
} else {
  MapView = Marker = UrlTile = null;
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
          .leaflet-control-attribution {
            display: none !important;
          }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          const userLoc = ${userLoc};
          const clinics = ${clinicsJson};

          const map = L.map('map', {
            zoomControl: false
          });

          L.control.zoom({
            position: 'bottomright'
          }).addTo(map);

          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19
          }).addTo(map);

          if (userLoc) {
            map.setView([userLoc.lat, userLoc.lon], 13);
            const userIcon = L.icon({
              iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-blue.png',
              shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
              iconSize: [25, 41],
              iconAnchor: [12, 41],
              popupAnchor: [1, -34],
              shadowSize: [41, 41]
            });
            L.marker([userLoc.lat, userLoc.lon], { icon: userIcon }).addTo(map).bindPopup('Your Location');
          } else {
            map.setView([9.0192, 38.7468], 12);
          }

          const clinicIcon = L.icon({
            iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            popupAnchor: [1, -34],
            shadowSize: [41, 41]
          });

          clinics.forEach(c => {
            if (c.latitude && c.longitude) {
              const marker = L.marker([c.latitude, c.longitude], { icon: clinicIcon }).addTo(map);
              marker.bindPopup('<b>' + c.name + '</b><br>' + (c.address_line || c.region || ''));
              marker.on('click', () => {
                window.parent.postMessage({ type: 'CLINIC_SELECTED', clinicId: c.id }, '*');
              });
            }
          });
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

export default function FindClinicsScreen() {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [location, setLocation] = useState<{ lat: number; lon: number } | null>(
    null,
  );
  const [limit, setLimit] = useState(5);
  const [selectedClinic, setSelectedClinic] = useState<any | null>(null);
  const drawerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;
      const loc = await Location.getCurrentPositionAsync({});
      setLocation({ lat: loc.coords.latitude, lon: loc.coords.longitude });
    })();
  }, []);

  const nearbyQuery = useNearbyClinics(
    location?.lat,
    location?.lon,
    10,
    limit,
    selectedServices,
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

  const onMarkerPress = (clinic: any) => {
    setSelectedClinic(clinic);
  };

  const closeDrawer = () => setSelectedClinic(null);

  const drawerTranslate = drawerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [
      Dimensions.get("window").height,
      Dimensions.get("window").height - 260,
    ],
  });

  return (
    <ScreenWrapper>
      <View style={{ padding: 16 }}>
        <Text
          style={{
            fontSize: 20,
            fontWeight: "700",
            color: colors.heading,
            marginBottom: 8,
          }}
        >
          {t("findClinics.title") ?? "Find Clinics"}
        </Text>

        {/* Search clinics input (keep) */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: "#fff",
            borderRadius: 12,
            paddingHorizontal: 12,
            borderWidth: 1,
            borderColor: colors.gray[200],
            marginBottom: 12,
          }}
        >
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t("findClinics.searchPlaceholder") ?? "Search clinics"}
            style={{ flex: 1, height: 44 }}
          />
        </View>

        {/* Service filter chips (new) */}
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 8,
            marginBottom: 12,
          }}
        >
          {SERVICES.map((s) => {
            const active = selectedServices.includes(s.key);
            return (
              <Pressable
                key={s.key}
                onPress={() => toggleService(s.key)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 20,
                  backgroundColor: active ? colors.primary : "#fff",
                  borderWidth: 1,
                  borderColor: colors.gray[200],
                  marginRight: 8,
                  marginBottom: 8,
                }}
              >
                <Text
                  style={{
                    color: active ? "#fff" : colors.gray[800],
                    fontWeight: "600",
                  }}
                >
                  {s.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Map */}
        <View
          style={{
            height: 320,
            borderRadius: 12,
            overflow: "hidden",
            marginBottom: 12,
          }}
        >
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
              <Text style={{ color: colors.gray[500] }}>
                Map unavailable — native module not loaded
              </Text>
            </View>
          ) : location ? (
            <MapView
              style={{ flex: 1 }}
              initialRegion={{
                latitude: location.lat,
                longitude: location.lon,
                latitudeDelta: 0.06,
                longitudeDelta: 0.06,
              }}
            >
              <UrlTile
                urlTemplate="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                maximumZ={19}
                tileSize={256}
              />
              {clinics.map((c: any) => (
                <Marker
                  key={c.id}
                  coordinate={{
                    latitude: c.latitude ?? 0,
                    longitude: c.longitude ?? 0,
                  }}
                  onPress={() => onMarkerPress(c)}
                >
                  <Image
                    source={require("@assets/svgs/onboarding_logo.png")}
                    style={{ width: 40, height: 40 }}
                  />
                </Marker>
              ))}
            </MapView>
          ) : (
            <View
              style={{
                flex: 1,
                backgroundColor: colors.gray[50],
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ color: colors.gray[500] }}>
                {t("findClinics.locating") ?? "Locating..."}
              </Text>
            </View>
          )}
        </View>

        {/* List of nearby clinics (limited by `limit`) */}
        <Text
          style={{
            fontSize: 13,
            fontWeight: "700",
            color: colors.gray[500],
            marginBottom: 8,
          }}
        >
          {t("findClinics.nearby") ?? "Nearby clinics"}
        </Text>
        <FlatList
          data={clinics}
          keyExtractor={(i) => i.id}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => onMarkerPress(item)}
              style={{
                backgroundColor: "#fff",
                padding: 12,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: colors.gray[200],
                marginBottom: 8,
              }}
            >
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: "700",
                  color: colors.gray[800],
                }}
              >
                {item.name}
              </Text>
              <Text style={{ fontSize: 13, color: colors.gray[500] }}>
                {item.address_line ?? item.region}
              </Text>
            </Pressable>
          )}
        />

        {/* Pagination control (adjust map render count) */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: 8,
          }}
        >
          <Text style={{ color: colors.gray[600] }}>
            {t("findClinics.showing")?.replace("%d", String(limit)) ??
              `Showing ${limit}`}
          </Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Pressable
              onPress={() => setLimit(Math.max(1, limit - 5))}
              style={{
                padding: 8,
                backgroundColor: "#fff",
                borderRadius: 8,
                borderWidth: 1,
                borderColor: colors.gray[200],
              }}
            >
              <Text>-</Text>
            </Pressable>
            <Pressable
              onPress={() => setLimit(limit + 5)}
              style={{
                padding: 8,
                backgroundColor: "#fff",
                borderRadius: 8,
                borderWidth: 1,
                borderColor: colors.gray[200],
              }}
            >
              <Text>+</Text>
            </Pressable>
          </View>
        </View>
      </View>

      {/* Bottom drawer for clinic details */}
      <Animated.View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          transform: [{ translateY: drawerTranslate }],
          height: 260,
          backgroundColor: "#fff",
          borderTopLeftRadius: 16,
          borderTopRightRadius: 16,
          padding: 16,
          shadowColor: "#000",
          shadowOpacity: 0.1,
          shadowRadius: 10,
        }}
      >
        {selectedClinic ? (
          <View>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 8,
              }}
            >
              <Text style={{ fontSize: 18, fontWeight: "700" }}>
                {selectedClinic.name}
              </Text>
              <Pressable onPress={closeDrawer}>
                <Text style={{ color: colors.primary }}>Close</Text>
              </Pressable>
            </View>
            <Text style={{ color: colors.gray[600], marginBottom: 4 }}>
              {selectedClinic.address_line ?? selectedClinic.region}
            </Text>
            <Text style={{ color: colors.gray[600], marginBottom: 8 }}>
              Services: {(selectedClinic.available_services || []).join(", ")}
            </Text>
            <Text style={{ color: colors.gray[800], fontWeight: "600" }}>
              Open now: {selectedClinic.open_now ? "Yes" : "No"}
            </Text>
          </View>
        ) : (
          <View style={{ alignItems: "center", justifyContent: "center" }}>
            <Text style={{ color: colors.gray[500] }}>
              {t("findClinics.selectMarker") ??
                "Tap a clinic marker to view details"}
            </Text>
          </View>
        )}
      </Animated.View>
    </ScreenWrapper>
  );
}
