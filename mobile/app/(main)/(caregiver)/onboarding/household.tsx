import { useState, useCallback, useRef, useMemo } from "react"
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native"
import MapView, { Marker } from "react-native-maps"
import { router, useFocusEffect } from "expo-router"
import * as Location from "expo-location"
import { MapPin, ArrowRight, ChevronLeft, Navigation } from "lucide-react-native"
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view"
import { ScreenWrapper } from "@/components/layout"
import { useAuthStore } from "@/store/authStore"
import { useLocationStore } from "@/store/locationStore"
import { createMyHousehold } from "@/api/profiles"
import { useToast } from "@/components/ToastProvider"
import { colors } from "@/constants/theme"

const DEFAULT_REGION = {
  latitude: 9.145,
  longitude: 40.4897,
  latitudeDelta: 6,
  longitudeDelta: 6,
}

export default function HouseholdOnboardingScreen() {
  const { showToast } = useToast()
  const profile = useAuthStore((s) => s.profile)
  const { regions, zonesByRegion, woredasByZone, kebelesByWoreda } = useLocationStore()
  const mapRef = useRef<any>(null)

  const [markerCoord, setMarkerCoord] = useState<{ latitude: number; longitude: number } | null>(null)
  const [addressLine, setAddressLine] = useState("")
  const [loading, setLoading] = useState(false)
  const [locating, setLocating] = useState(false)

  const areaNames = useMemo(() => {
    if (!profile) return { region: "", zone: "", woreda: "", kebele: "" }
    const regionName = regions.find((r) => r.id === profile.region_id)?.name ?? profile.region_id
    const allZones = Object.values(zonesByRegion).flat()
    const zoneName = allZones.find((z) => z.id === profile.zone_id)?.name ?? profile.zone_id
    const allWoredas = Object.values(woredasByZone).flat()
    const woredaName = allWoredas.find((w) => w.id === profile.woreda_id)?.name ?? profile.woreda_id
    const allKebeles = Object.values(kebelesByWoreda).flat()
    const kebeleName = allKebeles.find((k) => k.id === profile.kebele_id)?.name ?? profile.kebele_id
    return { region: regionName, zone: zoneName, woreda: woredaName, kebele: kebeleName }
  }, [profile, regions, zonesByRegion, woredasByZone, kebelesByWoreda])

  useFocusEffect(
    useCallback(() => {
      getUserLocation()
    }, []),
  )

  async function getUserLocation() {
    setLocating(true)
    try {
      const { status } = await Location.requestForegroundPermissionsAsync()
      if (status !== "granted") return
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })
      const coord = { latitude: loc.coords.latitude, longitude: loc.coords.longitude }
      setMarkerCoord(coord)
      mapRef.current?.animateToRegion(
        { latitude: coord.latitude, longitude: coord.longitude, latitudeDelta: 0.05, longitudeDelta: 0.05 },
        500,
      )
    } catch {
      showToast({ title: "Could not get location. Tap on map to set it.", type: "info" })
    } finally {
      setLocating(false)
    }
  }

  const handleMapPress = useCallback((e: any) => {
    if (!e.nativeEvent?.coordinate) return
    const { latitude, longitude } = e.nativeEvent.coordinate
    setMarkerCoord({ latitude, longitude })
  }, [])

  async function handleSubmit() {
    if (!markerCoord) {
      showToast({ title: "Please select your location on the map", type: "info" })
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
      showToast({ title: "Failed to create household. Please try again.", type: "error" })
    } finally {
      setLoading(false)
    }
  }

  return (
    <ScreenWrapper withSafeArea={false}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <View className="flex-1">
          <View className="flex-row items-center px-4 pt-14 pb-3">
            <Pressable onPress={() => router.back()} className="mr-3 p-1" hitSlop={8}>
              <ChevronLeft size={24} color={colors.heading} />
            </Pressable>
            <View className="flex-1">
              <Text className="text-lg font-bold text-heading">Set Up Your Household</Text>
              <Text className="text-sm text-gray-500">Step 1 of 3</Text>
            </View>
          </View>

          <KeyboardAwareScrollView
            className="flex-1"
            keyboardShouldPersistTaps="handled"
            extraScrollHeight={24}
            showsVerticalScrollIndicator={false}
          >
            {/* Area info */}
            <View className="mx-4 mb-3 rounded-xl border border-blue-100 bg-blue-50/60 p-3.5">
              <View className="flex-row items-center gap-1.5 mb-2">
                <MapPin size={15} color={colors.primary} />
                <Text className="text-xs font-semibold uppercase tracking-wide text-primary">Your Assigned Area</Text>
              </View>
              <Text className="text-sm text-gray-700 leading-5">
                {areaNames.region} &gt; {areaNames.zone} &gt; {areaNames.woreda} &gt; {areaNames.kebele}
              </Text>
            </View>

            {/* Map */}
            <View className="mx-4 mb-3 h-64 overflow-hidden rounded-xl">
              <MapView
                ref={mapRef}
                style={{ flex: 1 }}
                initialRegion={DEFAULT_REGION}
                onPress={handleMapPress}
                showsUserLocation={false}
                showsMyLocationButton={false}
              >
                {markerCoord && (
                  <Marker
                    coordinate={markerCoord}
                    draggable
                    onDragEnd={(e: any) =>
                      setMarkerCoord(e.nativeEvent.coordinate)
                    }
                  />
                )}
              </MapView>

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

            {markerCoord && (
              <Text className="mx-4 mb-3 text-xs text-gray-400">
                Lat: {markerCoord.latitude.toFixed(5)}, Lng: {markerCoord.longitude.toFixed(5)}
              </Text>
            )}

            {/* Address line */}
            <View className="mx-4 mb-6">
              <Text className="mb-1.5 text-sm font-medium text-gray-700">Address (optional)</Text>
              <View className="h-12 justify-center rounded-xl border border-gray-300 bg-white px-3.5">
                <TextInput
                  value={addressLine}
                  onChangeText={setAddressLine}
                  placeholder="e.g. Kebele 02, near the school"
                  placeholderTextColor={colors.placeholder}
                  className="text-base text-heading"
                  returnKeyType="done"
                />
              </View>
            </View>

            {/* Submit button */}
            <View className="px-4 pb-8">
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
                    <Text className="text-base font-semibold text-white">Next</Text>
                    <ArrowRight size={20} color={colors.white} />
                  </>
                )}
              </Pressable>
            </View>
          </KeyboardAwareScrollView>
        </View>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  )
}
