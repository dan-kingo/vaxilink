import { useState, useCallback, useRef } from "react"
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  Platform,
} from "react-native"
import { router, useFocusEffect } from "expo-router"
import * as Location from "expo-location"
import { useTranslation } from "react-i18next"
import { MapPin, ArrowRight, ChevronLeft, Navigation, Search, MapPinOff } from "lucide-react-native"
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view"
import { ScreenWrapper } from "@/components/layout"
import { useBottomSpacing } from "@/hooks/useBottomSpacing"
import { createMyHousehold } from "@/api/profiles"
import { useToast } from "@/components/ToastProvider"
import { ensureLocationPermission } from "@/lib/permissions"
import { colors } from "@/constants/theme"
import { OSM_RASTER_STYLE, type LngLat } from "@/lib/osmMapStyle"

let MLMap: any, Camera: any, Marker: any
if (Platform.OS !== "web") {
  try {
    const maps = require("@maplibre/maplibre-react-native")
    MLMap = maps.Map
    Camera = maps.Camera
    Marker = maps.Marker
  } catch (error) {
    console.warn("Failed to load @maplibre/maplibre-react-native on native:", error)
    MLMap = Camera = Marker = null
  }
} else {
  MLMap = Camera = Marker = null
}

// MapLibre camera center is [longitude, latitude]. Centered on Ethiopia.
const DEFAULT_CENTER: LngLat = [40.4897, 9.145]

export default function HouseholdOnboardingScreen() {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const { screenSpacing } = useBottomSpacing()
  const cameraRef = useRef<any>(null)

  const [markerCoord, setMarkerCoord] = useState<{ latitude: number; longitude: number } | null>(null)
  const [addressLine, setAddressLine] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [loading, setLoading] = useState(false)
  const [locating, setLocating] = useState(false)
  const [searching, setSearching] = useState(false)
  const [locationDenied, setLocationDenied] = useState(false)

  useFocusEffect(
    useCallback(() => {
      getUserLocation()
    }, []),
  )

  function animateTo(coord: { latitude: number; longitude: number }) {
    cameraRef.current?.easeTo({
      center: [coord.longitude, coord.latitude],
      zoom: 14,
      duration: 500,
    })
  }

  async function getUserLocation() {
    setLocating(true)
    try {
      const granted = await ensureLocationPermission()
      if (!granted) {
        setLocationDenied(true)
        return
      }
      setLocationDenied(false)
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })
      const coord = { latitude: loc.coords.latitude, longitude: loc.coords.longitude }
      setMarkerCoord(coord)
      animateTo(coord)
    } catch {
      showToast({ title: t("caregiverOnboarding.couldNotGetLocation"), type: "info" })
    } finally {
      setLocating(false)
    }
  }

  async function handleSearch() {
    const q = searchQuery.trim()
    if (!q) return
    setSearching(true)
    try {
      const results = await Location.geocodeAsync(q)
      if (!results.length) {
        showToast({ title: t("caregiverOnboarding.locationNotFound"), type: "info" })
        return
      }
      const coord = { latitude: results[0].latitude, longitude: results[0].longitude }
      setMarkerCoord(coord)
      animateTo(coord)
    } catch {
      showToast({ title: t("caregiverOnboarding.searchFailed"), type: "error" })
    } finally {
      setSearching(false)
    }
  }

  const handleMapPress = useCallback((e: any) => {
    // MapLibre press event: e.nativeEvent.lngLat = [longitude, latitude].
    const lngLat = e?.nativeEvent?.lngLat
    if (!lngLat) return
    setMarkerCoord({ latitude: lngLat[1], longitude: lngLat[0] })
  }, [])

  async function handleSubmit() {
    if (!markerCoord) {
      showToast({ title: t("caregiverOnboarding.selectLocation"), type: "info" })
      return
    }
    setLoading(true)
    try {
      await createMyHousehold({
        latitude: markerCoord.latitude,
        longitude: markerCoord.longitude,
        address_line: addressLine || null,
      })
      router.push("/(main)/(caregiver)/onboarding/emergency-contact")
    } catch {
      showToast({ title: t("caregiverOnboarding.createHouseholdFailed"), type: "error" })
    } finally {
      setLoading(false)
    }
  }

  return (
    <ScreenWrapper withSafeArea={false}>
      <View className="flex-1">
        <View className="flex-row items-center px-4 pt-14 pb-3">
          <Pressable onPress={() => router.back()} className="mr-3 p-1" hitSlop={8}>
            <ChevronLeft size={24} color={colors.heading} />
          </Pressable>
          <View className="flex-1">
            <Text className="text-lg font-bold text-heading">{t("caregiverOnboarding.householdTitle")}</Text>
            <Text className="text-sm text-gray-500">{t("caregiverOnboarding.step1of3")}</Text>
          </View>
        </View>

        <KeyboardAwareScrollView
          className="flex-1"
          contentContainerStyle={{ paddingBottom: screenSpacing }}
          keyboardShouldPersistTaps="handled"
          enableOnAndroid
          extraScrollHeight={100}
          showsVerticalScrollIndicator={false}
        >
          {/* Search */}
          <View className="mx-4 mb-3">
            <View className="h-12 flex-row items-center rounded-xl border border-gray-300 bg-white px-3.5">
              <Search size={18} color={colors.placeholder} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder={t("caregiverOnboarding.searchPlacePlaceholder")}
                placeholderTextColor={colors.placeholder}
                className="ml-2 flex-1 text-base text-heading"
                returnKeyType="search"
                onSubmitEditing={handleSearch}
              />
              <Pressable onPress={handleSearch} hitSlop={8} className="pl-2">
                {searching ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Text className="text-sm font-semibold text-primary">{t("caregiverOnboarding.search")}</Text>
                )}
              </Pressable>
            </View>
          </View>

          {/* Location permission banner */}
          {locationDenied && (
            <View className="mx-4 mb-3 flex-row items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5">
              <MapPinOff size={20} color={colors.warning} />
              <View className="flex-1">
                <Text className="text-sm text-amber-900">
                  {t("permissions.location.banner")}
                </Text>
                <Pressable onPress={getUserLocation} hitSlop={6} className="mt-1.5">
                  <Text className="text-sm font-semibold text-primary">
                    {t("permissions.location.enable")}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* Map */}
          <View className="mx-4 mb-3 h-105 overflow-hidden rounded-xl">
            {MLMap ? (
              // MapLibre renders keyless OpenStreetMap raster tiles (no Google Maps
              // API key required). Coordinates are [longitude, latitude]. Tap the map
              // to place / move the household marker.
              <MLMap
                style={{ flex: 1 }}
                mapStyle={OSM_RASTER_STYLE}
                onPress={handleMapPress}
              >
                <Camera
                  ref={cameraRef}
                  initialViewState={{ center: DEFAULT_CENTER, zoom: 5 }}
                />
                {markerCoord && (
                  <Marker
                    id="household"
                    lngLat={[markerCoord.longitude, markerCoord.latitude]}
                  >
                    <View
                      style={{
                        backgroundColor: colors.primary,
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        borderWidth: 3,
                        borderColor: "#fff",
                        alignItems: "center",
                        justifyContent: "center",
                        elevation: 5,
                      }}
                    >
                      <MapPin size={16} color="#fff" fill="#fff" />
                    </View>
                  </Marker>
                )}
              </MLMap>
            ) : (
              <View
                style={{
                  flex: 1,
                  backgroundColor: colors.gray[50],
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <MapPin size={36} color={colors.gray[300]} />
              </View>
            )}

            {/* Locate me button */}
            <Pressable
              onPress={getUserLocation}
              disabled={locating}
              className="absolute right-3 top-3 h-9 w-9 items-center justify-center rounded-full bg-white shadow-sm"
              style={{ elevation: 3 }}
            >
              {locating ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Navigation size={18} color={colors.primary} />
              )}
            </Pressable>
          </View>

          <View className="mx-4 mb-3 flex-row items-center gap-1.5">
            <MapPin size={14} color={colors.primary} />
            <Text className="text-xs text-gray-500">
              {markerCoord
                ? `Lat: ${markerCoord.latitude.toFixed(5)}, Lng: ${markerCoord.longitude.toFixed(5)}`
                : t("caregiverOnboarding.mapHint")}
            </Text>
          </View>

          {/* Address line */}
          <View className="mx-4 mb-6">
            <Text className="mb-1.5 text-sm font-medium text-gray-700">{t("caregiverOnboarding.addressLabel")}</Text>
            <View className="h-12 justify-center rounded-xl border border-gray-300 bg-white px-3.5">
              <TextInput
                value={addressLine}
                onChangeText={setAddressLine}
                placeholder={t("caregiverOnboarding.addressPlaceholder")}
                placeholderTextColor={colors.placeholder}
                className="text-base text-heading"
                returnKeyType="done"
              />
            </View>
          </View>

          {/* Submit button */}
          <View className="px-4">
            <Pressable
              onPress={handleSubmit}
              disabled={loading || !markerCoord}
              className={`h-14 flex-row items-center justify-center rounded-full bg-primary gap-2 ${
                loading || !markerCoord ? "opacity-60" : ""
              }`}
            >
              {loading ? (
                <ActivityIndicator color={colors.white} size="small" />
              ) : (
                <>
                  <Text className="text-base font-semibold text-white">{t("caregiverOnboarding.next")}</Text>
                  <ArrowRight size={20} color={colors.white} />
                </>
              )}
            </Pressable>
          </View>
        </KeyboardAwareScrollView>
      </View>
    </ScreenWrapper>
  )
}
