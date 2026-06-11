import { useEffect, useState, type ReactNode } from "react"
import { View } from "react-native"
import { SafeAreaProvider } from "react-native-safe-area-context"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { useAuthStore } from "@/store/authStore"
import { useBootstrap } from "@/hooks/useBootstrap"
import { initI18n } from "@/locales"
import { ToastProvider } from "@/components/ToastProvider"
import { PermissionDialogProvider } from "@/components/PermissionDialogProvider"
import { Splash } from "@/components/Splash"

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
    return <Splash />
  }

  return <>{children}</>
}

function LocalizationGate({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState(false)
  const [initError, setInitError] = useState(false)

  useEffect(() => {
    let mounted = true

    initI18n()
      .then(() => {
        if (mounted) setIsReady(true)
      })
      .catch(() => {
        if (mounted) {
          setInitError(true)
          setIsReady(true)
        }
      })

    return () => {
      mounted = false
    }
  }, [])

  if (!isReady) {
    return <Splash />
  }

  return <>{children}</>
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <SafeAreaProvider>
      <LocalizationGate>
        <QueryClientProvider client={queryClient}>
          <ToastProvider>
            <PermissionDialogProvider>
              <BootstrapGate>{children}</BootstrapGate>
            </PermissionDialogProvider>
          </ToastProvider>
        </QueryClientProvider>
      </LocalizationGate>
    </SafeAreaProvider>
  )
}
