import { useMemo, useState } from "react"
import { View, Text, Pressable, ScrollView, RefreshControl } from "react-native"
import { useTranslation } from "react-i18next"
import { router } from "expo-router"
import {
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Syringe,
  ChevronDown,
  ChevronUp,
} from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { CaregiverHeader } from "@/components/CaregiverHeader"
import { LoadingState } from "@/components/LoadingState"
import { ErrorState } from "@/components/ErrorState"
import { Shimmer } from "@/components/Shimmer"
import { useChildren } from "@/hooks/useChildren"
import { useSchedules } from "@/hooks/useSchedule"
import { colors } from "@/constants/theme"

function ScheduleShimmer() {
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 20 }}>
      <Shimmer width="40%" height={22} borderRadius={999} style={{ marginBottom: 16 }} />
      <View
        style={{
          backgroundColor: "#ffffff",
          borderRadius: 18,
          borderWidth: 1,
          borderColor: colors.gray[200],
          padding: 16,
          marginBottom: 12,
        }}
      >
        <Shimmer width="60%" height={16} borderRadius={999} style={{ marginBottom: 8 }} />
        <Shimmer width="40%" height={14} borderRadius={999} style={{ marginBottom: 8 }} />
        <Shimmer width="30%" height={14} borderRadius={999} />
      </View>
      <View
        style={{
          backgroundColor: "#ffffff",
          borderRadius: 18,
          borderWidth: 1,
          borderColor: colors.gray[200],
          padding: 16,
          marginBottom: 12,
        }}
      >
        <Shimmer width="50%" height={16} borderRadius={999} style={{ marginBottom: 8 }} />
        <Shimmer width="35%" height={14} borderRadius={999} style={{ marginBottom: 8 }} />
        <Shimmer width="25%" height={14} borderRadius={999} />
      </View>
    </View>
  )
}

function formatDate(dateStr: string) {
  const date = new Date(dateStr)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(date)
  target.setHours(0, 0, 0, 0)

  const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

  if (diffDays === 0) return "Today"
  if (diffDays === 1) return "Tomorrow"
  if (diffDays < 0) return `${Math.abs(diffDays)} day${Math.abs(diffDays) > 1 ? "s" : ""} ago`
  return `${diffDays} day${diffDays > 1 ? "s" : ""}`
}

function isDatePast(dateStr: string) {
  const date = new Date(dateStr)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return date < today
}

type DoseItem = {
  childId: string
  childName: string
  vaccine_name: string
  dose_number: number
  due_date: string
  status: "given" | "due" | "upcoming"
  is_overdue: boolean
  given_on: string | null
  recommended_age_label: string
}

function DoseCard({ dose }: { dose: DoseItem }) {
  const isOverdue = dose.status === "due" && isDatePast(dose.due_date)

  return (
    <Pressable
      onPress={() => router.push(`/(main)/(caregiver)/child-detail?id=${dose.childId}`)}
      style={({ pressed }) => ({
        backgroundColor: pressed ? "#F8FAFC" : "#ffffff",
        borderRadius: 16,
        borderWidth: 1,
        borderColor: isOverdue ? "#FECACA" : colors.gray[200],
        padding: 16,
        marginBottom: 10,
        borderLeftWidth: 4,
        borderLeftColor:
          dose.status === "given"
            ? colors.success
            : isOverdue
              ? colors.danger
              : dose.status === "due"
                ? colors.warning
                : colors.primary,
      })}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor:
              dose.status === "given"
                ? "#D1FAE5"
                : isOverdue
                  ? "#FEE2E2"
                  : dose.status === "due"
                    ? "#FEF3C7"
                    : "#DBEAFE",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {dose.status === "given" ? (
            <CheckCircle2 size={20} color={colors.success} />
          ) : isOverdue ? (
            <AlertTriangle size={20} color={colors.danger} />
          ) : (
            <Syringe size={20} color={colors.primary} />
          )}
        </View>

        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: "700", color: colors.heading }} numberOfLines={1}>
            {dose.vaccine_name} — Dose {dose.dose_number}
          </Text>
          <Text style={{ fontSize: 13, color: colors.gray[500], marginTop: 2 }}>
            {dose.childName}
          </Text>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 }}>
            <Clock size={12} color={colors.gray[400]} />
            {dose.status === "given" && dose.given_on ? (
              <Text style={{ fontSize: 12, color: colors.success, fontWeight: "600" }}>
                Given on {new Date(dose.given_on).toLocaleDateString()}
              </Text>
            ) : (
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "600",
                  color: isOverdue ? colors.danger : dose.status === "due" ? colors.warning : colors.primary,
                }}
              >
                {dose.status === "due" ? "Due " : "Due "}
                {formatDate(dose.due_date)}
              </Text>
            )}
          </View>
        </View>

        <View
          style={{
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: 8,
            backgroundColor:
              dose.status === "given"
                ? "#D1FAE5"
                : isOverdue
                  ? "#FEE2E2"
                  : dose.status === "due"
                    ? "#FEF3C7"
                    : "#DBEAFE",
          }}
        >
          <Text
            style={{
              fontSize: 11,
              fontWeight: "700",
              color:
                dose.status === "given"
                  ? "#065F46"
                  : isOverdue
                    ? "#991B1B"
                    : dose.status === "due"
                      ? "#92400E"
                      : "#1E40AF",
            }}
          >
            {dose.status === "given" ? "Done" : isOverdue ? "Overdue" : dose.status === "due" ? "Due" : "Future"}
          </Text>
        </View>
      </View>
    </Pressable>
  )
}

export default function ScheduleScreen() {
  const { t } = useTranslation()
  const { data: children, isLoading: loadingChildren, isError: errorChildren, refetch: refetchChildren } = useChildren()
  const {
    dueDoses,
    upcomingDoses,
    givenDoses,
    isLoading: loadingSchedules,
    isError: errorSchedules,
  } = useSchedules(children || [])
  const [showGiven, setShowGiven] = useState(false)

  const isLoading = loadingChildren || loadingSchedules
  const isError = errorChildren || errorSchedules

  const sortedDueDoses = useMemo(
    () =>
      [...dueDoses].sort((a, b) => {
        const aOverdue = isDatePast(a.due_date) ? 0 : 1
        const bOverdue = isDatePast(b.due_date) ? 0 : 1
        return aOverdue - bOverdue || new Date(a.due_date).getTime() - new Date(b.due_date).getTime()
      }),
    [dueDoses],
  )

  if (isLoading) {
    return (
      <ScreenWrapper withSafeArea={false}>
        <CaregiverHeader />
        <ScheduleShimmer />
      </ScreenWrapper>
    )
  }

  if (isError) {
    return (
      <ScreenWrapper withSafeArea={false}>
        <CaregiverHeader />
        <ErrorState onRetry={() => refetchChildren()} />
      </ScreenWrapper>
    )
  }

  return (
    <ScreenWrapper withSafeArea={false}>
      <CaregiverHeader />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 110, paddingTop: 20 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={() => refetchChildren()}
            tintColor={colors.primary}
          />
        }
      >
        <View style={{ paddingHorizontal: 20, marginBottom: 20 }}>
          <Text style={{ fontSize: 24, fontWeight: "800", color: colors.heading, letterSpacing: -0.5 }}>
            {t("caregiver.schedule")}
          </Text>
          <Text style={{ fontSize: 13, color: colors.gray[500], marginTop: 2 }}>
            {t("schedule.subtitle")}
          </Text>
        </View>

        {sortedDueDoses.length === 0 && upcomingDoses.length === 0 && givenDoses.length === 0 ? (
          <View style={{ flex: 1, alignItems: "center", paddingTop: 60, paddingHorizontal: 20 }}>
            <Calendar size={64} color={colors.gray[200]} />
            <Text style={{ fontSize: 18, fontWeight: "700", color: colors.heading, marginTop: 16 }}>
              {t("schedule.noSchedule")}
            </Text>
            <Text style={{ fontSize: 14, color: colors.gray[500], marginTop: 4, textAlign: "center", lineHeight: 20 }}>
              {t("schedule.noScheduleDesc")}
            </Text>
          </View>
        ) : (
          <>
            {sortedDueDoses.length > 0 && (
              <View style={{ marginBottom: 24 }}>
                <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 20, marginBottom: 12 }}>
                  <View
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: colors.danger,
                      marginRight: 8,
                    }}
                  />
                  <Text style={{ fontSize: 18, fontWeight: "800", color: colors.heading }}>
                    {t("schedule.dueNow")}
                  </Text>
                  <View
                    style={{
                      marginLeft: 8,
                      backgroundColor: "#FEE2E2",
                      paddingHorizontal: 8,
                      paddingVertical: 2,
                      borderRadius: 8,
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: "700", color: colors.danger }}>
                      {sortedDueDoses.length}
                    </Text>
                  </View>
                </View>
                <View style={{ paddingHorizontal: 20 }}>
                  {sortedDueDoses.map((dose, idx) => (
                    <DoseCard
                      key={`${dose.childId}-${dose.vaccine_id}-${dose.dose_number}`}
                      dose={dose}
                    />
                  ))}
                </View>
              </View>
            )}

            {upcomingDoses.length > 0 && (
              <View style={{ marginBottom: 24 }}>
                <Text
                  style={{
                    fontSize: 18,
                    fontWeight: "800",
                    color: colors.heading,
                    paddingHorizontal: 20,
                    marginBottom: 12,
                  }}
                >
                  {t("schedule.upcoming")}
                </Text>
                <View style={{ paddingHorizontal: 20 }}>
                  {upcomingDoses.map((dose, idx) => (
                    <DoseCard
                      key={`${dose.childId}-${dose.vaccine_id}-${dose.dose_number}`}
                      dose={dose}
                    />
                  ))}
                </View>
              </View>
            )}

            {givenDoses.length > 0 && (
              <View style={{ marginBottom: 24 }}>
                <Pressable
                  onPress={() => setShowGiven(!showGiven)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingHorizontal: 20,
                    marginBottom: 12,
                  }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <Text style={{ fontSize: 18, fontWeight: "800", color: colors.heading }}>
                      {t("schedule.given")}
                    </Text>
                    <View
                      style={{
                        marginLeft: 8,
                        backgroundColor: "#D1FAE5",
                        paddingHorizontal: 8,
                        paddingVertical: 2,
                        borderRadius: 8,
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: "700", color: "#065F46" }}>
                        {givenDoses.length}
                      </Text>
                    </View>
                  </View>
                  {showGiven ? (
                    <ChevronUp size={20} color={colors.gray[400]} />
                  ) : (
                    <ChevronDown size={20} color={colors.gray[400]} />
                  )}
                </Pressable>
                {showGiven && (
                  <View style={{ paddingHorizontal: 20 }}>
                    {givenDoses.slice(0, 10).map((dose, idx) => (
                      <DoseCard
                        key={`${dose.childId}-${dose.vaccine_id}-${dose.dose_number}`}
                        dose={dose}
                      />
                    ))}
                  </View>
                )}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </ScreenWrapper>
  )
}
