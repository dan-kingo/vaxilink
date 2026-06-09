import { useState, useEffect } from "react"
import { View, Text, Pressable, Image } from "react-native"
import { router } from "expo-router"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { Bell } from "lucide-react-native"
import { useAuthStore } from "@/store/authStore"
import { getUnreadCount } from "@/api/notifications"
import { colors } from "@/constants/theme"

export function CaregiverHeader() {
  const insets = useSafeAreaInsets()
  const profile = useAuthStore((s) => s.profile)
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    const fetchCount = async () => {
      if (!profile?.id) return
      try {
        const res = await getUnreadCount()
        if (res.data?.success && res.data?.data) {
          setUnreadCount(res.data.data.unread_count)
        }
      } catch {
        // silent
      }
    }
    fetchCount()
  }, [profile?.id])

  const firstName = profile?.full_name?.split(" ")[0] || ""

  return (
    <View
      style={{
        paddingTop: insets.top + 12,
        paddingBottom: 12,
        paddingHorizontal: 20,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        backgroundColor: "#ffffff",
        borderBottomWidth: 1,
        borderBottomColor: "#F1F5F9",
      }}
    >
      <Image
        source={require("@assets/svgs/vaxilink logo.png")}
        style={{ width: 110, height: 48 }}
        resizeMode="contain"
      />

      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Pressable
          onPress={() => router.push("/(main)/shared/notifications")}
          style={({ pressed }) => ({
            width: 42,
            height: 42,
            borderRadius: 21,
            backgroundColor: pressed ? "#F1F5F9" : "transparent",
            alignItems: "center",
            justifyContent: "center",
            position: "relative",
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
                backgroundColor: "#EF4444",
                alignItems: "center",
                justifyContent: "center",
                paddingHorizontal: 4,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: "800", color: "#ffffff" }}>
                {unreadCount > 9 ? "9+" : unreadCount}
              </Text>
            </View>
          )}
        </Pressable>

        <Pressable
          onPress={() => router.push("/(main)/(caregiver)/profile")}
          style={({ pressed }) => ({
            opacity: pressed ? 0.85 : 1,
          })}
        >
          {profile?.avatar_url ? (
            <Image
              source={{ uri: profile.avatar_url }}
              style={{
                width: 42,
                height: 42,
                borderRadius: 21,
                borderWidth: 1.5,
                borderColor: colors.primaryLight,
              }}
            />
          ) : (
            <View
              style={{
                width: 42,
                height: 42,
                borderRadius: 21,
                backgroundColor: "#FEF08A",
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 1.5,
                borderColor: "#FDE047",
              }}
            >
              <Text style={{ fontSize: 16, fontWeight: "800", color: "#A16207" }}>
                {firstName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
        </Pressable>
      </View>
    </View>
  )
}
