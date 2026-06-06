import { useEffect, useState, type ReactNode } from "react"
import { View, ActivityIndicator } from "react-native"
import { SafeAreaProvider } from "react-native-safe-area-context"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { useAuthStore } from "@/store/authStore"
import { useBootstrap } from "@/hooks/useBootstrap"
import { initI18n } from "@/locales"

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 30 * 1000,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 1,
    },
  },
})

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

function LocalizationGate({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    let mounted = true

    initI18n().finally(() => {
      if (mounted) setIsReady(true)
    })

    return () => {
      mounted = false
    }
  }, [])

  if (!isReady) {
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
      <LocalizationGate>
        <QueryClientProvider client={queryClient}>
          <BootstrapGate>{children}</BootstrapGate>
        </QueryClientProvider>
      </LocalizationGate>
    </SafeAreaProvider>
  )
}
