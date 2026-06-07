import { useEffect, useRef } from "react"
import { Platform } from "react-native"
import * as Notifications from "expo-notifications"
import { useAuthStore } from "@/store/authStore"
import { client } from "@/api/client"

export function usePushNotifications() {
  const profileId = useAuthStore((s) => s.profile?.id)
  const registeredRef = useRef(false)

  useEffect(() => {
    if (!profileId || registeredRef.current) return

    const register = async () => {
      try {
        const { status: existingStatus } = await Notifications.getPermissionsAsync()
        let finalStatus = existingStatus

        if (existingStatus !== "granted") {
          const { status } = await Notifications.requestPermissionsAsync()
          finalStatus = status
        }

        if (finalStatus !== "granted") return

        const tokenData = await Notifications.getExpoPushTokenAsync()
        const token = tokenData.data

        if (!token) return

        await client.post("/notifications/push-token", {
          token,
          platform: Platform.OS,
        })

        registeredRef.current = true
      } catch {
        // silent - push notification registration is best-effort
      }
    }

    register()
  }, [profileId])
}
