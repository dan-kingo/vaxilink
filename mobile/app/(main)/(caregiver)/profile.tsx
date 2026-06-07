import { View, Text, Pressable, ScrollView, Image, ActivityIndicator, RefreshControl } from "react-native"
import { useTranslation } from "react-i18next"
import { router } from "expo-router"
import {
  Users,
  CreditCard,
  MessageSquareText,
  Bell,
  Globe,
  ShieldCheck,
  HelpCircle,
  PhoneCall,
  Heart,
  ChevronRight,
  LogOut,
  User,
  ClipboardList,
  MapPin,
  Activity,
  KeyRound,
} from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { useAuthStore } from "@/store/authStore"
import { useLogout } from "@/hooks/useAuth"
import { useProfile } from "@/hooks/useProfile"
import { useLocationNames } from "@/hooks/useLocationNames"
import { colors } from "@/constants/theme"

type MenuItem = {
  id: string
  label: string
  icon: React.ReactNode
  onPress?: () => void
}

type MenuSection = {
  title: string
  items: MenuItem[]
}

export default function ProfileScreen() {
  const { t } = useTranslation()
  const profile = useAuthStore((s) => s.profile)
  const userEmail = useAuthStore((s) => s.userEmail)
  const logout = useLogout()
  const { refetch, isRefetching } = useProfile()
  const { data: locationNames, isLoading: locationLoading } = useLocationNames()

  const role = profile?.role ?? "caregiver"
  const iconSize = 22
  const iconColor = colors.primary

  const accountSectionItems: MenuItem[] =
    role === "caregiver"
      ? [
          {
            id: "manage-children",
            label: t("settings.manageChildren"),
            icon: <Users size={iconSize} color={iconColor} />,
            onPress: () => router.push("/(main)/(caregiver)/children"),
          },
          {
            id: "immunisation-cards",
            label: t("settings.digitalCards"),
            icon: <CreditCard size={iconSize} color={iconColor} />,
            onPress: () => router.push("/(main)/shared/digital-cards"),
          },
          {
            id: "feedback-history",
            label: t("settings.feedbackHistory"),
            icon: <MessageSquareText size={iconSize} color={iconColor} />,
            onPress: () => router.push("/(main)/shared/feedback-history"),
          },
          {
            id: "change-password",
            label: "Change Password",
            icon: <KeyRound size={iconSize} color={iconColor} />,
            onPress: () => router.push("/(main)/shared/change-password"),
          },
        ]
      : [
          {
            id: "my-assignments",
            label: t("hew.myAssignments"),
            icon: <ClipboardList size={iconSize} color={iconColor} />,
          },
          {
            id: "my-kebeles",
            label: t("hew.myKebeles"),
            icon: <MapPin size={iconSize} color={iconColor} />,
          },
          {
            id: "activity-log",
            label: t("hew.activityLog"),
            icon: <Activity size={iconSize} color={iconColor} />,
          },
          {
            id: "change-password",
            label: t("changePassword.title"),
            icon: <KeyRound size={iconSize} color={iconColor} />,
            onPress: () => router.push("change-password"),
          },
        ]

  const sections: MenuSection[] = [
    {
      title: t("settings.account"),
      items: accountSectionItems,
    },
    {
      title: t("settings.preferences"),
      items: [
        {
          id: "notifications",
          label: t("settings.notificationPreferences"),
          icon: <Bell size={iconSize} color={iconColor} />,
            onPress: () => router.push("/(main)/shared/notification-preferences"),
          },
          {
            id: "language",
            label: t("settings.languageSettings"),
            icon: <Globe size={iconSize} color={iconColor} />,
            onPress: () => router.push("/(main)/shared/language-settings"),
          },
          {
            id: "privacy",
            label: t("settings.privacySettings"),
            icon: <ShieldCheck size={iconSize} color={iconColor} />,
            onPress: () => router.push("/(main)/shared/privacy-settings"),
          },
      ],
    },
    {
      title: t("settings.support"),
      items: [
        {
          id: "help",
          label: t("settings.helpCenter"),
          icon: <HelpCircle size={iconSize} color={iconColor} />,
            onPress: () => router.push("/(main)/shared/help-center"),
          },
          {
            id: "contact",
            label: t("settings.contactSupport"),
            icon: <PhoneCall size={iconSize} color={iconColor} />,
            onPress: () => router.push("/(main)/shared/contact-support"),
          },
          {
            id: "about",
            label: t("settings.about"),
            icon: <Heart size={iconSize} color={iconColor} />,
            onPress: () => router.push("/(main)/shared/about"),
          },
      ],
    },
  ]

  const areaLabel = locationNames
    ? `${locationNames.regionName} > ${locationNames.zoneName} > ${locationNames.woredaName} > ${locationNames.kebeleName}`
    : profile
      ? `${profile.region_id?.slice(0, 8)}... / ${profile.kebele_id?.slice(0, 8)}...`
      : `${t("locations.kebele")} / ${t("locations.region")}`

  return (
    <ScreenWrapper>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} />
        }
      >
        {/* ── Profile Card ── */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: "#ffffff",
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.gray[200],
            padding: 16,
            marginBottom: 24,
          }}
        >
          {/* Avatar */}
          {profile?.avatar_url ? (
            <Image
              source={{ uri: profile.avatar_url }}
              style={{
                width: 100,
                height: 100,
                borderRadius: 50,
                marginRight: 16,
                borderWidth: 2,
                borderColor: colors.primary,
              }}
            />
          ) : (
            <View
              style={{
                width: 100,
                height: 100,
                borderRadius: 50,
                backgroundColor: colors.gray[100],
                alignItems: "center",
                justifyContent: "center",
                marginRight: 16,
                borderWidth: 2,
                borderColor: colors.primary,
              }}
            >
              <User size={44} color={colors.gray[400]} />
            </View>
          )}

          {/* Profile info */}
          <View style={{ flex: 1, gap: 2 }}>
            <Text
              style={{
                fontSize: 18,
                fontWeight: "700",
                color: colors.heading,
                marginBottom: 1,
              }}
            >
              {profile?.full_name ?? "User Name"}
            </Text>
            <Text
              style={{
                fontSize: 13,
                color: colors.gray[500],
                textTransform: "capitalize",
                marginBottom: 4,
              }}
            >
              {role === "caregiver"
                ? t("auth.roleCaregiver")
                : role === "hew"
                  ? t("auth.roleHew")
                  : t("auth.roleAdmin")}
            </Text>
            <Text style={{ fontSize: 13, color: colors.gray[600], marginBottom: 1 }}>
              {profile?.phone ?? t("main.noPhone")}
            </Text>
            <Text style={{ fontSize: 13, color: colors.gray[600], marginBottom: 1 }}>
              {userEmail || "user@email.com"}
            </Text>
            <Text style={{ fontSize: 13, color: colors.gray[600], marginBottom: 6 }}>
              {areaLabel}
            </Text>

            {/* Edit Profile Button */}
            <Pressable
              onPress={() => router.push("/(main)/shared/edit-profile")}
              style={({ pressed }) => ({
                backgroundColor: pressed ? colors.primaryDark : colors.primary,
                borderRadius: 8,
                paddingVertical: 10,
                paddingHorizontal: 20,
                alignItems: "center",
              })}
            >
              <Text style={{ color: "#ffffff", fontWeight: "600", fontSize: 14 }}>
                {t("profileCard.editProfile")}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* ── Menu Sections ── */}
        {sections.map((section) => (
          <View key={section.title} style={{ marginBottom: 20 }}>
            <Text
              style={{
                fontSize: 15,
                fontWeight: "700",
                color: colors.heading,
                marginBottom: 10,
                paddingLeft: 2,
              }}
            >
              {section.title}
            </Text>

            <View
              style={{
                backgroundColor: "#ffffff",
                borderRadius: 14,
                borderWidth: 1,
                borderColor: colors.gray[200],
                overflow: "hidden",
              }}
            >
              {section.items.map((item, idx) => (
                <Pressable
                  key={item.id}
                  onPress={item.onPress}
                  style={({ pressed }) => ({
                    flexDirection: "row",
                    alignItems: "center",
                    paddingVertical: 15,
                    paddingHorizontal: 16,
                    backgroundColor: pressed ? colors.gray[50] : "transparent",
                    borderBottomWidth: idx < section.items.length - 1 ? 1 : 0,
                    borderBottomColor: colors.gray[100],
                  })}
                >
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: colors.primaryLight,
                      alignItems: "center",
                      justifyContent: "center",
                      marginRight: 14,
                    }}
                  >
                    {item.icon}
                  </View>

                  <Text
                    style={{
                      flex: 1,
                      fontSize: 15,
                      fontWeight: "500",
                      color: colors.gray[800],
                    }}
                  >
                    {item.label}
                  </Text>

                  <ChevronRight size={18} color={colors.gray[400]} />
                </Pressable>
              ))}
            </View>
          </View>
        ))}

        {/* ── Logout Button ── */}
        <Pressable
          onPress={() => logout.mutate()}
          disabled={logout.isPending}
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            borderRadius: 14,
            borderWidth: 1.5,
            borderColor: colors.primary,
            paddingVertical: 14,
            marginTop: 4,
            marginBottom: 8,
            backgroundColor: pressed || logout.isPending ? colors.primaryLight : "transparent",
            opacity: logout.isPending ? 0.7 : 1,
          })}
        >
          {logout.isPending ? (
            <ActivityIndicator color={colors.primary} size="small" />
          ) : (
            <LogOut size={20} color={colors.primary} />
          )}
          <Text style={{ fontSize: 16, fontWeight: "600", color: colors.primary }}>
            {logout.isPending ? t("main.loggingOut") : t("main.logout")}
          </Text>
        </Pressable>
      </ScrollView>
    </ScreenWrapper>
  )
}
