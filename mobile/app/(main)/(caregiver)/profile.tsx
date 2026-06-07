import { View, Text, Pressable, ScrollView, Image, ActivityIndicator } from "react-native"
import { useTranslation } from "react-i18next"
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
} from "lucide-react-native"
import { router } from "expo-router"
import { ScreenWrapper } from "@/components/layout"
import { useAuthStore } from "@/store/authStore"
import { useLogout } from "@/hooks/useAuth"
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
  const logout = useLogout()

  const iconSize = 22
  const iconColor = colors.primary

  const sections: MenuSection[] = [
    {
      title: "Account Section",
      items: [
        {
          id: "manage-children",
          label: "Manage Children",
          icon: <Users size={iconSize} color={iconColor} />,
          onPress: () => router.push("/(main)/(caregiver)/children"),
        },
        {
          id: "immunisation-cards",
          label: "Digital Immunisation Cards",
          icon: <CreditCard size={iconSize} color={iconColor} />,
        },
        {
          id: "feedback-history",
          label: "Feedback History",
          icon: <MessageSquareText size={iconSize} color={iconColor} />,
        },
      ],
    },
    {
      title: "Preferences Section",
      items: [
        {
          id: "notifications",
          label: "Notification Preferences",
          icon: <Bell size={iconSize} color={iconColor} />,
          onPress: () => router.push("notification-preferences"),
        },
        {
          id: "language",
          label: "Language Settings",
          icon: <Globe size={iconSize} color={iconColor} />,
          onPress: () => router.push("language-settings"),
        },
        {
          id: "privacy",
          label: "Privacy Settings",
          icon: <ShieldCheck size={iconSize} color={iconColor} />,
          onPress: () => router.push("privacy-settings"),
        },
      ],
    },
    {
      title: "Support Section",
      items: [
        {
          id: "help",
          label: "Help Center",
          icon: <HelpCircle size={iconSize} color={iconColor} />,
          onPress: () => router.push("help-center"),
        },
        {
          id: "contact",
          label: "Contact Support",
          icon: <PhoneCall size={iconSize} color={iconColor} />,
          onPress: () => router.push("contact-support"),
        },
        {
          id: "about",
          label: "About VaxiLink",
          icon: <Heart size={iconSize} color={iconColor} />,
          onPress: () => router.push("about"),
        },
      ],
    },
  ]

  return (
    <ScreenWrapper>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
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
          {/* Avatar placeholder */}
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
              {profile?.role ?? "Caregiver"}
            </Text>
            <Text style={{ fontSize: 13, color: colors.gray[600], marginBottom: 1 }}>
              {profile?.phone ?? "+00-0000 0000"}
            </Text>
            <Text style={{ fontSize: 13, color: colors.gray[600], marginBottom: 1 }}>
              {/* Email placeholder — will come from API */}
              {"user@email.com"}
            </Text>
            <Text style={{ fontSize: 13, color: colors.gray[600], marginBottom: 6 }}>
              Area / Kebele
            </Text>

            {/* Edit Profile Button */}
            <Pressable
              style={({ pressed }) => ({
                backgroundColor: pressed ? colors.primaryDark : colors.primary,
                borderRadius: 8,
                paddingVertical: 10,
                paddingHorizontal: 20,
                alignItems: "center",
              })}
            >
              <Text style={{ color: "#ffffff", fontWeight: "600", fontSize: 14 }}>
                Edit Profile
              </Text>
            </Pressable>
          </View>
        </View>

        {/* ── Menu Sections ── */}
        {sections.map((section) => (
          <View key={section.title} style={{ marginBottom: 20 }}>
            {/* Section Title */}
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

            {/* Section Card */}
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
                  {/* Icon container */}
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

                  {/* Label */}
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

                  {/* Chevron */}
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
            {logout.isPending ? "Logging out..." : "Logout"}
          </Text>
        </Pressable>
      </ScrollView>
    </ScreenWrapper>
  )
}
