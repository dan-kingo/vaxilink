import { View, ActivityIndicator } from "react-native"
import { Redirect } from "expo-router"
import { useAuthStore } from "@/store/authStore"

export default function Index() {
  const isLoading = useAuthStore((s) => s.isLoading)
  const onboardingDone = useAuthStore((s) => s.onboardingDone)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    )
  }

  if (!onboardingDone) return <Redirect href="/(onboarding)" />
  if (isAuthenticated) return <Redirect href="/(main)" />
  return <Redirect href="/(auth)" />
}
