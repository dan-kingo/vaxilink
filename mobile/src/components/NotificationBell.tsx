import { useState, useEffect, useCallback } from "react"
import { Pressable, Text, View, AppState } from "react-native"
import { router } from "expo-router"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { Bell } from "lucide-react-native"
import { colors } from "@/constants/theme"
import { getUnreadCount } from "@/api/notifications"
import { useAuthStore } from "@/store/authStore"

export function NotificationBell() {
  const insets = useSafeAreaInsets()
  const profileId = useAuthStore((s) => s.profile?.id)
  const [unreadCount, setUnreadCount] = useState(0)

  const fetchCount = useCallback(async () => {
    if (!profileId) return
    try {
      const res = await getUnreadCount()
      if (res.data.data) {
        setUnreadCount(res.data.data.unread_count)
      }
    } catch {
      // silent
    }
  }, [profileId])

  useEffect(() => {
    fetchCount()
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") fetchCount()
    })
    return () => sub.remove()
  }, [fetchCount])

  return (
    <Pressable
      onPress={() => router.push("/(main)/shared/notifications")}
      style={({ pressed }) => ({
        position: "absolute",
        top: insets.top + 8,
        right: 16,
        zIndex: 100,
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: pressed ? colors.gray[100] : "#ffffff",
        alignItems: "center",
        justifyContent: "center",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.12,
        shadowRadius: 6,
        elevation: 4,
      })}
    >
      <Bell size={24} color={colors.gray[700]} />
      {unreadCount > 0 && (
        <View
          style={{
            position: "absolute",
            top: -2,
            right: -2,
            minWidth: 20,
            height: 20,
            borderRadius: 10,
            backgroundColor: "#ef4444",
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 4,
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: "800", color: "#ffffff" }}>
            {unreadCount > 99 ? "99+" : unreadCount}
          </Text>
        </View>
      )}
    </Pressable>
  )
}
