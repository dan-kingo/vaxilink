import { View, Text, TouchableOpacity, Image } from "react-native"
import { router } from "expo-router"
import { Camera, Bell, MapPin, HardDrive } from "lucide-react-native"
import { useTranslation } from "react-i18next"
import { ScreenWrapper, Container } from "@/components/layout"
import { asyncStorage } from "@/lib/storage"
import { useAuthStore } from "@/store/authStore"

const permissions = [
  {
    icon: Camera,
    titleKey: "onboarding.permissions.camera.title",
    descriptionKey: "onboarding.permissions.camera.description",
  },
  {
    icon: MapPin,
    titleKey: "onboarding.permissions.location.title",
    descriptionKey: "onboarding.permissions.location.description",
  },
  {
    icon: Bell,
    titleKey: "onboarding.permissions.notifications.title",
    descriptionKey: "onboarding.permissions.notifications.description",
  },
  {
    icon: HardDrive,
    titleKey: "onboarding.permissions.storage.title",
    descriptionKey: "onboarding.permissions.storage.description",
  },
]

export default function PermissionsScreen() {
  const { t } = useTranslation()
  const setOnboardingDone = useAuthStore((s) => s.setOnboardingDone)

  const handleContinue = async () => {
    await asyncStorage.setOnboardingDone()
    setOnboardingDone(true)
    router.replace("/(auth)")
  }

  return (
    <ScreenWrapper>
      <Container className="justify-between">
        <View className="flex-1 items-center justify-center pt-12">
          <Image
            source={require("../../assets/svgs/vaxilink logo.png")}
            style={{ width: 144, height: 144, marginBottom: 16 }}
            resizeMode="contain"
          />
          <Text className="text-2xl font-bold text-gray-900">{t("onboarding.permissionsTitle")}</Text>
          <Text className="mt-2 text-center text-base text-gray-500">
            {t("onboarding.permissionsDescription")}
          </Text>
        </View>

        <View className="gap-5 px-4">
          {permissions.map((permission) => (
            <View key={permission.titleKey} className="flex-row items-center gap-4">
              <View className="rounded-xl bg-amber-50 p-3">
                <permission.icon size={24} color="#d97706" />
              </View>
              <View className="flex-1">
                <Text className="text-base font-semibold text-gray-900">{t(permission.titleKey)}</Text>
                <Text className="text-sm text-gray-500">{t(permission.descriptionKey)}</Text>
              </View>
            </View>
          ))}
        </View>

        <View className="px-4 pb-8 pt-8">
          <TouchableOpacity
            onPress={handleContinue}
            className="items-center rounded-xl bg-blue-600 py-4"
          >
            <Text className="text-base font-semibold text-white">{t("onboarding.continue")}</Text>
          </TouchableOpacity>
        </View>
      </Container>
    </ScreenWrapper>
  )
}
