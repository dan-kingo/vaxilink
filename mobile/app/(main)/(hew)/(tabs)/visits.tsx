import { useState } from "react"
import { View, Text, Pressable, FlatList, ActivityIndicator } from "react-native"
import { useTranslation } from "react-i18next"
import { router } from "expo-router"
import { CalendarPlus, CircleCheck, Clock, MapPin } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { useBottomSpacing } from "@/hooks/useBottomSpacing"
import { HewHeader } from "@/components/HewHeader"
import { Shimmer } from "@/components/Shimmer"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { useAuthStore } from "@/store/authStore"
import { useHomeVisits, useCompleteHomeVisit } from "@/hooks/useHomeVisits"
import { useToast } from "@/components/ToastProvider"
import type { HomeVisit, HomeVisitStatus } from "@/api/homeVisits"
import { colors } from "@/constants/theme"

const STATUS_FILTERS: (HomeVisitStatus | "all")[] = ["all", "planned", "completed", "missed"]

const STATUS_COLORS: Record<HomeVisitStatus, string> = {
  planned: colors.primary,
  completed: colors.success,
  missed: colors.danger,
  cancelled: colors.gray[500],
}

export default function HewVisitsScreen() {
  const { t } = useTranslation()
  const { tabBarSpacing } = useBottomSpacing()
  const { showToast } = useToast()
  const hewId = useAuthStore((s) => s.profile?.id)
  const [filter, setFilter] = useState<HomeVisitStatus | "all">("all")
  const [completing, setCompleting] = useState<HomeVisit | null>(null)

  const { data, isLoading, refetch, isFetching } = useHomeVisits({
    hew_profile_id: hewId,
    status: filter === "all" ? undefined : filter,
    limit: 50,
  })
  const complete = useCompleteHomeVisit()

  const visits = data?.data ?? []

  const onConfirmComplete = async () => {
    if (!completing) return
    const visit = completing
    setCompleting(null)
    try {
      await complete.mutateAsync({ visit })
      showToast({ title: t("hewVisits.completed"), type: "success" })
    } catch {
      showToast({ title: t("hewVisits.completeFailed"), type: "error" })
    }
  }

  return (
    <ScreenWrapper withSafeArea={false}>
      <HewHeader />
      <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
        <Text style={{ fontSize: 22, fontWeight: "800", color: colors.heading, marginBottom: 12 }}>
          {t("hewVisits.title")}
        </Text>
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 4 }}>
          {STATUS_FILTERS.map((s) => {
            const active = filter === s
            return (
              <Pressable
                key={s}
                onPress={() => setFilter(s)}
                style={{
                  paddingVertical: 7,
                  paddingHorizontal: 14,
                  borderRadius: 20,
                  backgroundColor: active ? colors.primary : "#ffffff",
                  borderWidth: 1,
                  borderColor: active ? colors.primary : colors.gray[200],
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "600",
                    color: active ? "#ffffff" : colors.gray[600],
                    textTransform: "capitalize",
                  }}
                >
                  {t(`hewVisits.filter.${s}`)}
                </Text>
              </Pressable>
            )
          })}
        </View>
      </View>

      {isLoading ? (
        <View style={{ paddingHorizontal: 20, paddingTop: 16 }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <Shimmer key={i} width="100%" height={76} borderRadius={14} style={{ marginBottom: 10 }} />
          ))}
        </View>
      ) : visits.length === 0 ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40 }}>
          <MapPin size={48} color={colors.gray[300]} />
          <Text style={{ fontSize: 15, color: colors.gray[500], marginTop: 12, textAlign: "center" }}>
            {t("hewVisits.empty")}
          </Text>
        </View>
      ) : (
        <FlatList
          data={visits}
          keyExtractor={(v) => v.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: tabBarSpacing }}
          refreshing={isFetching}
          onRefresh={refetch}
          renderItem={({ item }) => (
            <View
              style={{
                backgroundColor: "#ffffff",
                borderRadius: 14,
                borderWidth: 1,
                borderColor: colors.gray[200],
                padding: 14,
                marginBottom: 10,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Text style={{ flex: 1, fontSize: 15, fontWeight: "600", color: colors.gray[800] }} numberOfLines={1}>
                  {item.visit_purpose}
                </Text>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 4,
                    backgroundColor: STATUS_COLORS[item.status] + "15",
                    borderRadius: 6,
                    paddingVertical: 2,
                    paddingHorizontal: 8,
                  }}
                >
                  {item.status === "completed" ? (
                    <CircleCheck size={12} color={STATUS_COLORS[item.status]} />
                  ) : (
                    <Clock size={12} color={STATUS_COLORS[item.status]} />
                  )}
                  <Text style={{ fontSize: 11, fontWeight: "600", color: STATUS_COLORS[item.status] }}>
                    {t(`hewVisits.filter.${item.status}`)}
                  </Text>
                </View>
              </View>
              <Text style={{ fontSize: 12, color: colors.gray[500], marginTop: 4 }}>
                {new Date(item.scheduled_for).toLocaleDateString()}
              </Text>
              {item.status === "planned" && (
                <Pressable
                  onPress={() => setCompleting(item)}
                  style={({ pressed }) => ({
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                    borderRadius: 10,
                    paddingVertical: 10,
                    marginTop: 12,
                    backgroundColor: pressed ? colors.primaryLight : colors.primaryLight,
                  })}
                >
                  <CircleCheck size={16} color={colors.primary} />
                  <Text style={{ fontSize: 13, fontWeight: "600", color: colors.primary }}>
                    {t("hewVisits.markComplete")}
                  </Text>
                </Pressable>
              )}
            </View>
          )}
        />
      )}

      {/* FAB */}
      <Pressable
        onPress={() => router.push("/(main)/(hew)/visit-form")}
        style={({ pressed }) => ({
          position: "absolute",
          bottom: 24,
          right: 20,
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: pressed ? colors.primaryDark : colors.primary,
          alignItems: "center",
          justifyContent: "center",
          elevation: 8,
        })}
      >
        <CalendarPlus size={26} color="#ffffff" />
      </Pressable>

      <ConfirmDialog
        visible={!!completing}
        title={t("hewVisits.completeTitle")}
        message={t("hewVisits.completeConfirm")}
        confirmLabel={t("hewVisits.markComplete")}
        cancelLabel={t("confirm.cancel")}
        onConfirm={onConfirmComplete}
        onCancel={() => setCompleting(null)}
      />
    </ScreenWrapper>
  )
}
