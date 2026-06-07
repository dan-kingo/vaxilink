import { useEffect } from "react"
import { router } from "expo-router"
import { useAuthStore } from "@/store/authStore"
import { useNetworkStore } from "@/store/networkStore"
import { Splash } from "@/components/Splash"
import { useToast } from "@/components/ToastProvider"

export default function Index() {
  const isLoading = useAuthStore((s) => s.isLoading)
  const onboardingDone = useAuthStore((s) => s.onboardingDone)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  
  const isConnected = useNetworkStore((s) => s.isConnected)
  const { showToast } = useToast()

  useEffect(() => {
    // Wait until the initial global loading (e.g., from BootstrapGate) is finished
    if (isLoading) return

    // Show the splash screen for an extra minimum duration, then check network and redirect
    const timer = setTimeout(() => {
      // Check network connectivity
      if (!isConnected) {
        showToast({
          title: "Offline",
          message: "You are currently offline. Local data will sync when you reconnect.",
          type: "offline",
          duration: 4000,
        })
      }

      // Navigate to the correct flow
      if (!onboardingDone) {
        router.replace("/(onboarding)")
      } else if (isAuthenticated) {
        router.replace("/(main)")
      } else {
        router.replace("/(auth)")
      }
    }, 1500)

    return () => clearTimeout(timer)
  }, [isLoading, onboardingDone, isAuthenticated, isConnected, showToast])

  return <Splash />
}
