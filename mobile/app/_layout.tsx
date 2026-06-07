import "../global.css"

import { Stack } from "expo-router"
import { StatusBar } from "expo-status-bar"
import { GestureHandlerRootView } from "react-native-gesture-handler"
import { AppProviders } from "@/providers/AppProviders"
import { NetworkProvider } from "@/providers/NetworkProvider"
import { EventProvider } from "@/providers/EventProvider"
import { OfflineBanner } from "@/components/OfflineBanner"
import { usePushNotifications } from "@/hooks/usePushNotifications"

export default function RootLayout() {
  usePushNotifications()
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AppProviders>
        <NetworkProvider>
          <EventProvider>
            <StatusBar style="dark" />
            <OfflineBanner />
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="index" />
              <Stack.Screen name="(onboarding)" />
              <Stack.Screen name="(auth)" />
              <Stack.Screen name="(main)" />
            </Stack>
          </EventProvider>
        </NetworkProvider>
      </AppProviders>
    </GestureHandlerRootView>
  )
}
