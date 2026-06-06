import type { ReactNode } from "react"
import { View, ActivityIndicator } from "react-native"
import { SafeAreaProvider } from "react-native-safe-area-context"
import { useAuthStore } from "@/store/authStore"
import { useBootstrap } from "@/hooks/useBootstrap"

type AppProvidersProps = {
  children: ReactNode
}

function BootstrapGate({ children }: { children: ReactNode }) {
  useBootstrap()
  const isLoading = useAuthStore((s) => s.isLoading)

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    )
  }

  return <>{children}</>
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <SafeAreaProvider>
      <BootstrapGate>{children}</BootstrapGate>
    </SafeAreaProvider>
  )
}
