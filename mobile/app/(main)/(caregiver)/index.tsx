import { useState, useEffect } from "react"
import { View, Text, Pressable, ScrollView, Image, ActivityIndicator } from "react-native"
import { useTranslation } from "react-i18next"
import { router } from "expo-router"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { Bell } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { useAuthStore } from "@/store/authStore"
import { useProfile } from "@/hooks/useProfile"
import { useToast } from "@/components/ToastProvider"
import { getUnreadCount } from "@/api/notifications"
import { colors } from "@/constants/theme"
import { LinearGradient } from "expo-linear-gradient"

export default function HomeScreen() {
  const { t } = useTranslation()
  const insets = useSafeAreaInsets()
  const profile = useAuthStore((s) => s.profile)
  const { isFetching } = useProfile()
  const { showToast } = useToast()
  
  const [unreadCount, setUnreadCount] = useState(0)

  // Fetch unread count for notification badge
  useEffect(() => {
    const fetchCount = async () => {
      if (!profile?.id) return
      try {
        const res = await getUnreadCount()
        if (res.data?.success && res.data?.data) {
          setUnreadCount(res.data.data.unread_count)
        }
      } catch {
        // silent fallback
      }
    }
    fetchCount()
  }, [profile?.id])

  // Get dynamic greeting based on system time
  const getGreeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return t("caregiver.goodMorning")
    if (hour < 17) return t("caregiver.goodAfternoon")
    return t("caregiver.goodEvening")
  }

  const firstName = profile?.full_name?.split(" ")[0] || "Sarah"
  const vaccinationProgress = 85
  const vaccinesCompleted = 11
  const totalVaccines = 13

  return (
    <ScreenWrapper withSafeArea={false} style={{ backgroundColor: "#F7FAFD" }}>
      {/* ── Header ── */}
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
          {/* Notification Bell */}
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
                  top: 8,
                  right: 8,
                  width: 9,
                  height: 9,
                  borderRadius: 4.5,
                  backgroundColor: "#EF4444",
                  borderWidth: 1.5,
                  borderColor: "#ffffff",
                }}
              />
            )}
          </Pressable>

          {/* User Profile Avatar */}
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
                  backgroundColor: "#FEF08A", // bright yellow circle background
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

      {/* ── Scrollable Dashboard Content ── */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 110, paddingTop: 16 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Welcome & Greetings */}
        <View style={{ paddingHorizontal: 20, marginBottom: 20 }}>
          <Text style={{ fontSize: 26, fontWeight: "800", color: colors.heading, letterSpacing: -0.5 }}>
            {getGreeting()}, {firstName}
          </Text>
          <Text style={{ fontSize: 14, color: colors.gray[500], marginTop: 2, fontWeight: "500" }}>
            {t("caregiver.tagline")}
          </Text>
        </View>

        {/* ── Upcoming Vaccine Card (Fixed Blue Card) ── */}
        <LinearGradient
          colors={["#2588EB", "#38BDF8"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{
            marginHorizontal: 20,
            marginBottom: 24,
            borderRadius: 24,
            padding: 20,
            shadowColor: colors.primary,
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.2,
            shadowRadius: 16,
            elevation: 8,
          }}
        >
          {/* Card Title (Full width at the top) */}
          <Text style={{ color: "#ffffff", fontSize: 18, fontWeight: "700", marginBottom: 12 }}>
            {t('caregiver.upcomingVaccine')}
          </Text>

          {/* Row section containing details and image side-by-side */}
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            {/* Left side details */}
            <View style={{ flex: 1, paddingRight: 12 }}>
              <View style={{ gap: 3 }}>
                <Text style={{ color: "#ffffff", fontSize: 15 }}>
                  <Text style={{ fontWeight: "700" }}>{t('caregiver.child')}</Text>
                  <Text style={{ fontWeight: "400" }}>Samuel Bekele</Text>
                </Text>
                <Text style={{ color: "#ffffff", fontSize: 14 }}>
                  <Text style={{ fontWeight: "700" }}>{t('caregiver.vaccine')}</Text>
                  <Text style={{ fontWeight: "400" }}>Pentavalent 3</Text>
                </Text>
                <Text style={{ color: "#ffffff", fontSize: 14 }}>
                  <Text style={{ fontWeight: "700" }}>{t('caregiver.due')}</Text>
                  <Text style={{ fontWeight: "400" }}>Tomorrow</Text>
                </Text>
              </View>

              {/* View Details Button */}
              <Pressable
                onPress={() => router.push("/(main)/(caregiver)/schedule")}
                style={({ pressed }) => ({
                  backgroundColor: pressed ? "#E8F0FE" : "#ffffff",
                  alignSelf: "flex-start",
                  paddingHorizontal: 18,
                  paddingVertical: 8,
                  borderRadius: 12,
                  marginTop: 16,
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.1,
                  shadowRadius: 4,
                  elevation: 2,
                })}
              >
                <Text style={{ color: colors.primary, fontWeight: "700", fontSize: 14 }}>
                  {t('caregiver.viewDetails')}
                </Text>
              </Pressable>
            </View>

            {/* Right side illustration image */}
            <Image
              source={require("@assets/svgs/injection child.png")}
              style={{
                width: 116,
                height: 116,
              }}
              resizeMode="contain"
            />
          </View>
        </LinearGradient>

        {/* ── Vaccination Progress ── */}
        <View style={{ marginBottom: 24 }}>
          <Text style={{ fontSize: 18, fontWeight: "800", color: colors.heading, paddingHorizontal: 20, marginBottom: 12 }}>
            {t('caregiver.vaccinationProgress')}
          </Text>
          <View
            style={{
              marginHorizontal: 20,
              backgroundColor: "#ffffff",
              borderRadius: 20,
              borderWidth: 1,
              borderColor: "#E2E8F0",
              padding: 16,
              flexDirection: "row",
              alignItems: "center",
              shadowColor: "#0F172A",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.04,
              shadowRadius: 10,
              elevation: 2,
            }}
          >
            {/* Custom CSS Circular Track */}
            <View
              style={{
                width: 76,
                height: 76,
                borderRadius: 38,
                borderWidth: 6.5,
                borderColor: "#EBF3FF", // background track
                borderTopColor: colors.primary, // active segment
                borderRightColor: colors.primary, // active segment
                borderLeftColor: colors.primary, // active segment
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ fontSize: 16, fontWeight: "800", color: colors.heading }}>
                {vaccinationProgress}%
              </Text>
            </View>

            {/* Progress Texts */}
            <View style={{ flex: 1, marginLeft: 20 }}>
              <Text style={{ fontSize: 18, fontWeight: "800", color: colors.heading }}>
                {t("caregiver.percentCompleted", { percent: vaccinationProgress })}
              </Text>
              <Text style={{ fontSize: 12, color: colors.gray[500], marginTop: 2, fontWeight: "500" }}>
                {t("caregiver.vaccinesCompleted", { count: vaccinesCompleted, total: totalVaccines })}
              </Text>
            </View>
          </View>
        </View>

        {/* ── Quick Actions ── */}
        <View>
          <Text style={{ fontSize: 18, fontWeight: "800", color: colors.heading, paddingHorizontal: 20, marginBottom: 12 }}>
            {t("caregiver.quickActions")}
          </Text>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              paddingHorizontal: 16,
              width: "100%",
            }}
          >
            {/* Add Child */}
            <Pressable
              onPress={() => router.push("/(main)/(caregiver)/children")}
              style={({ pressed }) => ({
                flex: 1,
                marginHorizontal: 4,
                backgroundColor: "#EBF3FF", // light blue
                borderRadius: 18,
                paddingVertical: 14,
                paddingHorizontal: 8,
                alignItems: "center",
                justifyContent: "center",
                minHeight: 116,
                borderWidth: 1,
                borderColor: "#DBEAFE",
                transform: [{ scale: pressed ? 0.96 : 1 }],
              })}
            >
              <Image
                source={require("@assets/svgs/add children icon.png")}
                style={{ width: 44, height: 44 }}
                resizeMode="contain"
              />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  color: colors.gray[800],
                  textAlign: "center",
                  marginTop: 8,
                }}
                numberOfLines={2}
              >
                {t("caregiver.addChild")}
              </Text>
            </Pressable>

            {/* Digital Card */}
            <Pressable
              onPress={() => router.push("/(main)/shared/digital-cards")}
              style={({ pressed }) => ({
                flex: 1,
                marginHorizontal: 4,
                backgroundColor: "#E8F6EE", // light green
                borderRadius: 18,
                paddingVertical: 14,
                paddingHorizontal: 8,
                alignItems: "center",
                justifyContent: "center",
                minHeight: 116,
                borderWidth: 1,
                borderColor: "#D1FAE5",
                transform: [{ scale: pressed ? 0.96 : 1 }],
              })}
            >
              <Image
                source={require("@assets/svgs/digital card.png")}
                style={{ width: 44, height: 44 }}
                resizeMode="contain"
              />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  color: colors.gray[800],
                  textAlign: "center",
                  marginTop: 8,
                }}
                numberOfLines={2}
              >
                {t("caregiver.digitalCard")}
              </Text>
            </Pressable>

            {/* Find Clinic */}
            <Pressable
              onPress={() =>
                showToast({
                  title: t("status.comingSoon"),
                  message: t("status.featureInProgress"),
                  type: "info",
                })
              }
              style={({ pressed }) => ({
                flex: 1,
                marginHorizontal: 4,
                backgroundColor: "#EBF3FF", // light blue
                borderRadius: 18,
                paddingVertical: 14,
                paddingHorizontal: 8,
                alignItems: "center",
                justifyContent: "center",
                minHeight: 116,
                borderWidth: 1,
                borderColor: "#DBEAFE",
                transform: [{ scale: pressed ? 0.96 : 1 }],
              })}
            >
              <Image
                source={require("@assets/svgs/find clinic.png")}
                style={{ width: 44, height: 44 }}
                resizeMode="contain"
              />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  color: colors.gray[800],
                  textAlign: "center",
                  marginTop: 8,
                }}
                numberOfLines={2}
              >
                {t("caregiver.findClinic")}
              </Text>
            </Pressable>

            {/* Health Education */}
            <Pressable
              onPress={() => router.push("/(main)/(caregiver)/education")}
              style={({ pressed }) => ({
                flex: 1,
                marginHorizontal: 4,
                backgroundColor: "#E8F6EE", // light green
                borderRadius: 18,
                paddingVertical: 14,
                paddingHorizontal: 8,
                alignItems: "center",
                justifyContent: "center",
                minHeight: 116,
                borderWidth: 1,
                borderColor: "#D1FAE5",
                transform: [{ scale: pressed ? 0.96 : 1 }],
              })}
            >
              <Image
                source={require("@assets/svgs/education card.png")}
                style={{ width: 44, height: 44 }}
                resizeMode="contain"
              />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  color: colors.gray[800],
                  textAlign: "center",
                  marginTop: 8,
                }}
                numberOfLines={2}
              >
                {t("caregiver.healthEducation")}
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </ScreenWrapper>
  )
}
