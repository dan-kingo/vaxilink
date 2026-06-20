import { View, Text, Pressable, ScrollView, ActivityIndicator } from "react-native"
import { useTranslation } from "react-i18next"
import { router } from "expo-router"
import { useQuery } from "@tanstack/react-query"
import {
  Baby,
  Syringe,
  TriangleAlert,
  BellRing,
  ClipboardPlus,
  CalendarPlus,
  Users,
  ChevronRight,
} from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { NotificationBell } from "@/components/NotificationBell"
import { Shimmer } from "@/components/Shimmer"
import { useAuthStore } from "@/store/authStore"
import { getOverview, getRecentActivity } from "@/api/analytics"
import { colors } from "@/constants/theme"

const TONE_COLORS: Record<string, string> = {
  primary: colors.primary,
  success: colors.success,
  warning: colors.warning,
  destructive: colors.danger,
}

function KpiCard({
  icon,
  label,
  value,
  tint,
}: {
  icon: React.ReactNode
  label: string
  value: number | string
  tint: string
}) {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#ffffff",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.gray[200],
        padding: 14,
        gap: 8,
      }}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          backgroundColor: tint + "15",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {icon}
      </View>
      <Text style={{ fontSize: 22, fontWeight: "800", color: colors.heading }}>{value}</Text>
      <Text style={{ fontSize: 12, color: colors.gray[500] }}>{label}</Text>
    </View>
  )
}

function QuickAction({
  icon,
  label,
  onPress,
}: {
  icon: React.ReactNode
  label: string
  onPress: () => void
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        backgroundColor: pressed ? colors.gray[50] : "#ffffff",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.gray[200],
        paddingVertical: 16,
        alignItems: "center",
        gap: 8,
      })}
    >
      {icon}
      <Text style={{ fontSize: 12, fontWeight: "600", color: colors.gray[700], textAlign: "center" }}>
        {label}
      </Text>
    </Pressable>
  )
}

export default function HewDashboardScreen() {
  const { t } = useTranslation()
  const profile = useAuthStore((s) => s.profile)

  const overview = useQuery({
    queryKey: ["hew-overview"],
    queryFn: async () => (await getOverview()).data.data,
  })

  const activity = useQuery({
    queryKey: ["hew-recent-activity"],
    queryFn: async () => (await getRecentActivity({ limit: 8 })).data.data,
  })

  const stats = overview.data

  return (
    <ScreenWrapper>
      <NotificationBell />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={{ fontSize: 22, fontWeight: "800", color: colors.heading }}>
          {t("hewDashboard.greeting", { name: profile?.full_name ?? "" })}
        </Text>
        <Text style={{ fontSize: 13, color: colors.gray[500], marginTop: 2 }}>
          {t("hewDashboard.subtitle")}
        </Text>

        {/* KPI grid */}
        {overview.isLoading ? (
          <View style={{ flexDirection: "row", gap: 12, marginTop: 20 }}>
            <Shimmer width="100%" height={110} borderRadius={14} style={{ flex: 1 }} />
            <Shimmer width="100%" height={110} borderRadius={14} style={{ flex: 1 }} />
          </View>
        ) : (
          <>
            <View style={{ flexDirection: "row", gap: 12, marginTop: 20 }}>
              <KpiCard
                icon={<Baby size={20} color={colors.primary} />}
                label={t("hewDashboard.totalChildren")}
                value={stats?.total_children ?? 0}
                tint={colors.primary}
              />
              <KpiCard
                icon={<Syringe size={20} color={colors.success} />}
                label={t("hewDashboard.activeChildren")}
                value={stats?.active_children ?? 0}
                tint={colors.success}
              />
            </View>
            <View style={{ flexDirection: "row", gap: 12, marginTop: 12 }}>
              <KpiCard
                icon={<TriangleAlert size={20} color={colors.danger} />}
                label={t("hewDashboard.zeroDose")}
                value={stats?.zero_dose_children ?? 0}
                tint={colors.danger}
              />
              <KpiCard
                icon={<BellRing size={20} color={colors.warning} />}
                label={t("hewDashboard.pendingReminders")}
                value={(stats?.pending_upcoming_reminders ?? 0) + (stats?.pending_missed_reminders ?? 0)}
                tint={colors.warning}
              />
            </View>
          </>
        )}

        {/* Quick actions */}
        <Text style={sectionLabel}>{t("hewDashboard.quickActions")}</Text>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <QuickAction
            icon={<ClipboardPlus size={24} color={colors.primary} />}
            label={t("hewDashboard.recordVaccine")}
            onPress={() => router.push("/(main)/(hew)/children")}
          />
          <QuickAction
            icon={<CalendarPlus size={24} color={colors.primary} />}
            label={t("hewDashboard.logVisit")}
            onPress={() => router.push("/(main)/(hew)/visit-form")}
          />
          <QuickAction
            icon={<Users size={24} color={colors.primary} />}
            label={t("hewDashboard.viewChildren")}
            onPress={() => router.push("/(main)/(hew)/children")}
          />
        </View>

        {/* Recent activity */}
        <Text style={sectionLabel}>{t("hewDashboard.recentActivity")}</Text>
        {activity.isLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 12 }} />
        ) : (activity.data ?? []).length === 0 ? (
          <Text style={{ fontSize: 13, color: colors.gray[400], marginTop: 8 }}>
            {t("hewDashboard.noActivity")}
          </Text>
        ) : (
          <View
            style={{
              backgroundColor: "#ffffff",
              borderRadius: 14,
              borderWidth: 1,
              borderColor: colors.gray[200],
              overflow: "hidden",
            }}
          >
            {(activity.data ?? []).map((item, idx, arr) => (
              <View
                key={item.id}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: 12,
                  paddingHorizontal: 14,
                  borderBottomWidth: idx < arr.length - 1 ? 1 : 0,
                  borderBottomColor: colors.gray[100],
                }}
              >
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: TONE_COLORS[item.tone] ?? colors.gray[400],
                    marginRight: 12,
                  }}
                />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: "600", color: colors.gray[800] }} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.gray[500] }} numberOfLines={1}>
                    {item.detail}
                  </Text>
                </View>
                <ChevronRight size={16} color={colors.gray[300]} />
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </ScreenWrapper>
  )
}

const sectionLabel = {
  fontSize: 13,
  fontWeight: "700" as const,
  color: colors.gray[500],
  textTransform: "uppercase" as const,
  letterSpacing: 0.5,
  marginTop: 24,
  marginBottom: 12,
}
