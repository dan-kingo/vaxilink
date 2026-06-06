import { View, Text, TouchableOpacity, Image } from "react-native"
import { router } from "expo-router"
import { Camera, Bell, MapPin, HardDrive } from "lucide-react-native"
import { ScreenWrapper, Container } from "@/components/layout"
import { asyncStorage } from "@/lib/storage"
import { useAuthStore } from "@/store/authStore"

const permissions = [
  {
    icon: Camera,
    title: "Camera",
    description: "Take photos of children for identification",
  },
  {
    icon: MapPin,
    title: "Location",
    description: "Assign children to the correct region",
  },
  {
    icon: Bell,
    title: "Notifications",
    description: "Receive vaccination reminders and updates",
  },
  {
    icon: HardDrive,
    title: "Storage",
    description: "Save vaccination records for offline access",
  },
]

export default function PermissionsScreen() {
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
          <Text className="text-2xl font-bold text-gray-900">App Permissions</Text>
          <Text className="mt-2 text-center text-base text-gray-500">
            VaxiLink needs a few permissions to work properly
          </Text>
        </View>

        <View className="gap-5 px-4">
          {permissions.map((permission) => (
            <View key={permission.title} className="flex-row items-center gap-4">
              <View className="rounded-xl bg-amber-50 p-3">
                <permission.icon size={24} color="#d97706" />
              </View>
              <View className="flex-1">
                <Text className="text-base font-semibold text-gray-900">{permission.title}</Text>
                <Text className="text-sm text-gray-500">{permission.description}</Text>
              </View>
            </View>
          ))}
        </View>

        <View className="px-4 pb-8 pt-8">
          <TouchableOpacity
            onPress={handleContinue}
            className="items-center rounded-xl bg-blue-600 py-4"
          >
            <Text className="text-base font-semibold text-white">Continue</Text>
          </TouchableOpacity>
        </View>
      </Container>
    </ScreenWrapper>
  )
}
