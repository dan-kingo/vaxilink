import { View } from "react-native"
import { Redirect } from "expo-router"
import { useAuthStore } from "@/store/authStore"
import { Shimmer } from "@/components/Shimmer"

export default function Index() {
  const isLoading = useAuthStore((s) => s.isLoading)
  const onboardingDone = useAuthStore((s) => s.onboardingDone)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <View className="w-full max-w-[260px] gap-4 px-8">
          <Shimmer height={20} width="76%" borderRadius={999} />
          <Shimmer height={14} width="100%" borderRadius={999} />
          <Shimmer height={14} width="64%" borderRadius={999} />
        </View>
      </View>
    )
  }

  if (!onboardingDone) return <Redirect href="/(onboarding)" />
  if (isAuthenticated) return <Redirect href="/(main)" />
  return <Redirect href="/(auth)" />
}
