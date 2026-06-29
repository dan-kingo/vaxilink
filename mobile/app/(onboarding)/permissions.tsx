import { useState } from "react"
import { View, Text, TouchableOpacity, Image, Switch, Dimensions } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { router } from "expo-router"
import { Camera, Bell, MapPin, HardDrive } from "lucide-react-native"
import { useTranslation } from "react-i18next"
import * as Notifications from "expo-notifications"
import { asyncStorage } from "@/lib/storage"
import {
  ensureCameraPermission,
  ensureLocationPermission,
  ensurePhotoLibraryPermission,
} from "@/lib/permissions"
import { useAuthStore } from "@/store/authStore"
import { LinearGradient } from "expo-linear-gradient"
import { colors } from "@/constants/theme"

const { height } = Dimensions.get("window")

const permissionsConfig = [
  {
    id: "camera",
    icon: Camera,
    titleKey: "onboarding.permissions.camera.title",
    descriptionKey: "onboarding.permissions.camera.description",
    color: "#0284c7", // sky-600
    bgColor: "#e0f2fe", // sky-100
  },
  {
    id: "location",
    icon: MapPin,
    titleKey: "onboarding.permissions.location.title",
    descriptionKey: "onboarding.permissions.location.description",
    color: "#059669", // emerald-600
    bgColor: "#d1fae5", // emerald-100
  },
  {
    id: "notifications",
    icon: Bell,
    titleKey: "onboarding.permissions.notifications.title",
    descriptionKey: "onboarding.permissions.notifications.description",
    color: "#d97706", // amber-600
    bgColor: "#fef3c7", // amber-100
  },
  {
    id: "storage",
    icon: HardDrive,
    titleKey: "onboarding.permissions.storage.title",
    descriptionKey: "onboarding.permissions.storage.description",
    color: "#7c3aed", // violet-600
    bgColor: "#ede9fe", // violet-100
  },
]

export default function PermissionsScreen() {
  const { t } = useTranslation()
  const setOnboardingDone = useAuthStore((s) => s.setOnboardingDone)
  const [toggles, setToggles] = useState<Record<string, boolean>>({
    camera: false,
    location: false,
    notifications: false,
    storage: false,
  })

  // Maps each toggle to the real OS permission request. Storage maps to the
  // media library (the closest Expo analog used for saving/picking photos).
  const requestPermission = async (id: string): Promise<boolean> => {
    switch (id) {
      case "camera":
        return ensureCameraPermission()
      case "location":
        return ensureLocationPermission()
      case "storage":
        return ensurePhotoLibraryPermission()
      case "notifications": {
        const { granted } = await Notifications.requestPermissionsAsync()
        return granted
      }
      default:
        return false
    }
  }

  const togglePermission = async (id: string) => {
    // Turning a toggle off is local-only; turning it on triggers the real OS
    // prompt and reflects whatever the user actually granted.
    if (toggles[id]) {
      setToggles((prev) => ({ ...prev, [id]: false }))
      return
    }
    const granted = await requestPermission(id)
    setToggles((prev) => ({ ...prev, [id]: granted }))
  }

  const isAllTogglesOn = Object.values(toggles).every(Boolean)

  const handleContinue = async () => {
    // Make sure any toggles left on but not yet prompted are requested before we
    // leave onboarding (e.g. the user enabled a switch then tapped Continue fast).
    for (const [id, enabled] of Object.entries(toggles)) {
      if (enabled) await requestPermission(id)
    }
    await asyncStorage.setOnboardingDone()
    setOnboardingDone(true)
    router.replace("/(auth)")
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#F8FAFC" }}>
      {/* Background Section (Top) */}
      <View style={{ height: height * 0.35, position: "relative" }}>
        <LinearGradient
          colors={["#F8FAFC", "#E2E8F0"]}
          style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 40 }}
        >
          <Image
            source={require("../../assets/svgs/vaxilink logo.png")}
            style={{ width: 160, height: 60 }}
            resizeMode="contain"
          />
        </LinearGradient>
      </View>

      {/* Bottom Drawer */}
      <View
        style={{
          flex: 1,
          backgroundColor: "#ffffff",
          borderTopLeftRadius: 36,
          borderTopRightRadius: 36,
          paddingHorizontal: 24,
          paddingTop: 16,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -10 },
          shadowOpacity: 0.08,
          shadowRadius: 20,
          elevation: 10,
        }}
      >
        {/* Drag Indicator Pill */}
        <View style={{ alignItems: "center", marginBottom: 24 }}>
          <View style={{ width: 48, height: 6, borderRadius: 3, backgroundColor: "#E2E8F0" }} />
        </View>

        <Text style={{ fontSize: 26, fontWeight: "800", color: "#0F172A", marginBottom: 8, letterSpacing: -0.5 }}>
          {t("onboarding.permissionsTitle", "Permissions")}
        </Text>
        <Text style={{ fontSize: 14, color: "#64748B", marginBottom: 28, lineHeight: 20 }}>
          {t("onboarding.permissionsDescription", "Choose what you'd like to share to make VaxiLink work best for you.")}
        </Text>

        {/* Permissions List */}
        <View style={{ gap: 20, flex: 1 }}>
          {permissionsConfig.map((permission) => {
            const isEnabled = toggles[permission.id]
            return (
              <View key={permission.id} style={{ flexDirection: "row", alignItems: "center" }}>
                {/* Icon */}
                <View
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 16,
                    backgroundColor: isEnabled ? permission.bgColor : "#F1F5F9",
                    alignItems: "center",
                    justifyContent: "center",
                    marginRight: 16,
                  }}
                >
                  <permission.icon size={24} color={isEnabled ? permission.color : "#94A3B8"} />
                </View>

                {/* Text Content */}
                <View style={{ flex: 1, paddingRight: 12 }}>
                  <Text style={{ fontSize: 16, fontWeight: "700", color: isEnabled ? "#0F172A" : "#334155" }}>
                    {t(permission.titleKey)}
                  </Text>
                  <Text style={{ fontSize: 13, color: isEnabled ? "#475569" : "#94A3B8", marginTop: 2 }}>
                    {t(permission.descriptionKey)}
                  </Text>
                </View>

                {/* Switch */}
                <Switch
                  value={isEnabled}
                  onValueChange={() => togglePermission(permission.id)}
                  trackColor={{ false: "#E2E8F0", true: colors.primary }}
                  thumbColor={"#ffffff"}
                  ios_backgroundColor="#E2E8F0"
                />
              </View>
            )
          })}
        </View>

        {/* Continue Button */}
        <SafeAreaView edges={["bottom"]}>
          <TouchableOpacity
            onPress={handleContinue}
            disabled={!isAllTogglesOn}
            style={{
              backgroundColor: isAllTogglesOn ? colors.primary : "#CBD5E1",
              paddingVertical: 18,
              borderRadius: 20,
              alignItems: "center",
              marginTop: 10,
              marginBottom: 16,
              shadowColor: isAllTogglesOn ? colors.primary : "#CBD5E1",
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.25,
              shadowRadius: 12,
              elevation: 6,
            }}
          >
            <Text style={{ color: "#ffffff", fontSize: 16, fontWeight: "700" }}>
              {t("onboarding.continue", "Complete Setup")}
            </Text>
          </TouchableOpacity>
        </SafeAreaView>
      </View>
    </View>
  )
}
