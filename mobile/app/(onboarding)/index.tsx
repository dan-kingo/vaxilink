import { View, Text, TouchableOpacity } from "react-native"
import { router } from "expo-router"
import { ShieldCheck, WifiOff, MapPin } from "lucide-react-native"
import { ScreenWrapper, Container } from "@/components/layout"

const features = [
  {
    icon: MapPin,
    title: "Location-Based",
    description: "Track immunizations by region, zone, woreda, and kebele",
  },
  {
    icon: WifiOff,
    title: "Works Offline",
    description: "Register children and record vaccinations without internet",
  },
  {
    icon: ShieldCheck,
    title: "Healthcare Grade",
    description: "Secure, reliable vaccination records for your community",
  },
]

export default function WelcomeScreen() {
  return (
    <ScreenWrapper>
      <Container className="justify-between">
        <View className="flex-1 items-center justify-center">
          <View className="mb-6 h-20 w-20 items-center justify-center rounded-2xl bg-blue-600">
            <Text className="text-4xl font-bold text-white">V</Text>
          </View>

          <Text className="text-3xl font-bold text-gray-900">VaxiLink</Text>
          <Text className="mt-2 text-center text-base text-gray-500">
            Immunization tracking made simple
          </Text>
        </View>

        <View className="gap-6 px-4">
          {features.map((feature) => (
            <View key={feature.title} className="flex-row items-center gap-4">
              <View className="rounded-xl bg-blue-50 p-3">
                <feature.icon size={24} color="#2563eb" />
              </View>
              <View className="flex-1">
                <Text className="text-base font-semibold text-gray-900">{feature.title}</Text>
                <Text className="text-sm text-gray-500">{feature.description}</Text>
              </View>
            </View>
          ))}
        </View>

        <View className="px-4 pb-8 pt-8">
          <TouchableOpacity
            onPress={() => router.push("/(onboarding)/permissions")}
            className="items-center rounded-xl bg-blue-600 py-4"
          >
            <Text className="text-base font-semibold text-white">Get Started</Text>
          </TouchableOpacity>
        </View>
      </Container>
    </ScreenWrapper>
  )
}
