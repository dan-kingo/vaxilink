import { useEffect, useMemo, useState } from "react"
import {
  View,
  Text,
  Pressable,
  ScrollView,
  RefreshControl,
  Image,
  ActivityIndicator,
} from "react-native"
import { useTranslation } from "react-i18next"
import { router } from "expo-router"
import {
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Syringe,
} from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { CaregiverHeader } from "@/components/CaregiverHeader"
import { ErrorState } from "@/components/ErrorState"
import { Shimmer } from "@/components/Shimmer"
import { useChildren } from "@/hooks/useChildren"
import { useChildSchedule } from "@/hooks/useSchedule"
import { useBottomSpacing } from "@/hooks/useBottomSpacing"
import { useChildStore } from "@/store/childStore"
import { colors } from "@/constants/theme"

function ScheduleShimmer() {
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 20 }}>
      <Shimmer width="40%" height={22} borderRadius={999} style={{ marginBottom: 16 }} />
      {[0, 1, 2].map((i) => (
        <View
          key={i}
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
      ))}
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
  vaccine_id: string
  vaccine_name: string
  dose_number: number
  due_date: string
  status: "given" | "due" | "upcoming"
  is_overdue: boolean
  given_on: string | null
  recommended_age_label: string
}

type FilterKey = "all" | "overdue" | "due" | "upcoming" | "given"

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
          <Text style={{ fontSize: 12, color: colors.gray[400], marginTop: 2 }}>
            {dose.recommended_age_label}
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
                Due {formatDate(dose.due_date)}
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

const STATUS_ORDER: Record<string, number> = { overdue: 0, due: 1, upcoming: 2, given: 3 }

function sortDoses(doses: DoseItem[]) {
  return [...doses].sort((a, b) => {
    const aKey = a.status === "due" && isDatePast(a.due_date) ? "overdue" : a.status
    const bKey = b.status === "due" && isDatePast(b.due_date) ? "overdue" : b.status
    const orderDiff = STATUS_ORDER[aKey] - STATUS_ORDER[bKey]
    if (orderDiff !== 0) return orderDiff
    // Given doses: most recent first; others: soonest due first.
    if (aKey === "given") {
      return new Date(b.given_on ?? b.due_date).getTime() - new Date(a.given_on ?? a.due_date).getTime()
    }
    return new Date(a.due_date).getTime() - new Date(b.due_date).getTime()
  })
}

export default function ScheduleScreen() {
  const { t } = useTranslation()
  const { tabBarSpacing } = useBottomSpacing()
  const {
    data: children,
    isLoading: loadingChildren,
    isError: errorChildren,
    refetch: refetchChildren,
  } = useChildren()
  const { selectedChildId, setSelectedChildId } = useChildStore()
  const [filter, setFilter] = useState<FilterKey>("all")

  // Resolve the child whose schedule we show: the selected one if it still
  // exists, otherwise fall back to the first child. This keeps the screen in
  // sync with the header's "Switch Child" selection.
  const activeChildId = useMemo(() => {
    if (!children || children.length === 0) return undefined
    if (selectedChildId && children.some((c) => c.id === selectedChildId)) return selectedChildId
    return children[0].id
  }, [children, selectedChildId])

  // Persist the resolved child so the rest of the app shares the same selection.
  useEffect(() => {
    if (activeChildId && activeChildId !== selectedChildId) {
      setSelectedChildId(activeChildId)
    }
  }, [activeChildId, selectedChildId, setSelectedChildId])

  const selectedChild = children?.find((c) => c.id === activeChildId)
  const childName = selectedChild
    ? [selectedChild.first_name, selectedChild.last_name].filter(Boolean).join(" ")
    : ""

  // Keyed by activeChildId, so switching child refetches the correct schedule.
  const {
    data: schedule,
    isLoading: loadingSchedule,
    isFetching: fetchingSchedule,
    isError: errorSchedule,
    refetch: refetchSchedule,
  } = useChildSchedule(activeChildId)

  const allDoses: DoseItem[] = useMemo(
    () =>
      (schedule ?? []).map((d) => ({
        ...d,
        childId: activeChildId ?? "",
        childName,
      })),
    [schedule, activeChildId, childName],
  )

  const counts = useMemo(() => {
    let overdue = 0
    let due = 0
    let upcoming = 0
    let given = 0
    for (const d of allDoses) {
      if (d.status === "given") given++
      else if (d.status === "upcoming") upcoming++
      else if (d.status === "due") {
        due++
        if (isDatePast(d.due_date)) overdue++
      }
    }
    return { all: allDoses.length, overdue, due, upcoming, given }
  }, [allDoses])

  const filtered = useMemo(() => {
    const byFilter =
      filter === "overdue"
        ? allDoses.filter((d) => d.status === "due" && isDatePast(d.due_date))
        : filter === "due"
          ? allDoses.filter((d) => d.status === "due")
          : filter === "upcoming"
            ? allDoses.filter((d) => d.status === "upcoming")
            : filter === "given"
              ? allDoses.filter((d) => d.status === "given")
              : allDoses
    return sortDoses(byFilter)
  }, [allDoses, filter])

  const FILTERS: { key: FilterKey; label: string; count: number; color: string }[] = [
    { key: "all", label: t("schedule.all"), count: counts.all, color: colors.primary },
    { key: "overdue", label: t("schedule.overdue"), count: counts.overdue, color: colors.danger },
    { key: "due", label: t("schedule.due"), count: counts.due, color: colors.warning },
    { key: "upcoming", label: t("schedule.upcoming"), count: counts.upcoming, color: colors.primary },
    { key: "given", label: t("schedule.given"), count: counts.given, color: colors.success },
  ]

  if (loadingChildren) {
    return (
      <ScreenWrapper withSafeArea={false}>
        <CaregiverHeader />
        <ScheduleShimmer />
      </ScreenWrapper>
    )
  }

  if (errorChildren) {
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
        contentContainerStyle={{ paddingBottom: tabBarSpacing, paddingTop: 20 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={() => {
              refetchChildren()
              refetchSchedule()
            }}
            tintColor={colors.primary}
          />
        }
      >
        <View style={{ paddingHorizontal: 20, marginBottom: 16 }}>
          <Text style={{ fontSize: 24, fontWeight: "800", color: colors.heading, letterSpacing: -0.5 }}>
            {t("caregiver.schedule")}
          </Text>
          <Text style={{ fontSize: 13, color: colors.gray[500], marginTop: 2 }}>
            {t("schedule.subtitle")}
          </Text>
        </View>

        {!children || children.length === 0 ? (
          <View style={{ flex: 1, alignItems: "center", paddingTop: 60, paddingHorizontal: 20 }}>
            <Calendar size={64} color={colors.gray[200]} />
            <Text style={{ fontSize: 18, fontWeight: "700", color: colors.heading, marginTop: 16 }}>
              {t("schedule.noSchedule")}
            </Text>
            <Text style={{ fontSize: 14, color: colors.gray[500], marginTop: 4, textAlign: "center", lineHeight: 20 }}>
              {t("schedule.noChildren")}
            </Text>
          </View>
        ) : (
          <>
            {/* Child selector */}
            {children.length > 1 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 20, gap: 10, paddingBottom: 4 }}
                style={{ marginBottom: 16 }}
              >
                {children.map((child) => {
                  const isSelected = child.id === activeChildId
                  const name = [child.first_name, child.last_name].filter(Boolean).join(" ")
                  const initials = [child.first_name, child.last_name]
                    .filter((n): n is string => !!n)
                    .map((n) => n.charAt(0).toUpperCase())
                    .join("")
                  return (
                    <Pressable
                      key={child.id}
                      onPress={() => {
                        setSelectedChildId(child.id)
                        setFilter("all")
                      }}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 8,
                        paddingVertical: 8,
                        paddingHorizontal: 12,
                        borderRadius: 999,
                        backgroundColor: isSelected ? colors.primary : "#ffffff",
                        borderWidth: 1,
                        borderColor: isSelected ? colors.primary : colors.gray[200],
                      }}
                    >
                      {child.photo_url ? (
                        <Image
                          source={{ uri: child.photo_url }}
                          style={{ width: 26, height: 26, borderRadius: 13 }}
                        />
                      ) : (
                        <View
                          style={{
                            width: 26,
                            height: 26,
                            borderRadius: 13,
                            backgroundColor: isSelected ? "rgba(255,255,255,0.25)" : colors.gray[100],
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 11,
                              fontWeight: "800",
                              color: isSelected ? "#ffffff" : colors.gray[600],
                            }}
                          >
                            {initials}
                          </Text>
                        </View>
                      )}
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: "700",
                          color: isSelected ? "#ffffff" : colors.heading,
                        }}
                      >
                        {name}
                      </Text>
                    </Pressable>
                  )
                })}
              </ScrollView>
            )}

            {/* Status filter chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 20, gap: 8, paddingBottom: 4 }}
              style={{ marginBottom: 16 }}
            >
              {FILTERS.map((f) => {
                const isActive = filter === f.key
                return (
                  <Pressable
                    key={f.key}
                    onPress={() => setFilter(f.key)}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 6,
                      paddingVertical: 8,
                      paddingHorizontal: 14,
                      borderRadius: 999,
                      backgroundColor: isActive ? f.color : "#ffffff",
                      borderWidth: 1,
                      borderColor: isActive ? f.color : colors.gray[200],
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: "700",
                        color: isActive ? "#ffffff" : colors.gray[600],
                      }}
                    >
                      {f.label}
                    </Text>
                    <View
                      style={{
                        minWidth: 20,
                        paddingHorizontal: 6,
                        height: 20,
                        borderRadius: 10,
                        backgroundColor: isActive ? "rgba(255,255,255,0.25)" : colors.gray[100],
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: "800",
                          color: isActive ? "#ffffff" : colors.gray[500],
                        }}
                      >
                        {f.count}
                      </Text>
                    </View>
                  </Pressable>
                )
              })}
            </ScrollView>

            {/* Dose list */}
            {loadingSchedule || (fetchingSchedule && allDoses.length === 0) ? (
              <View style={{ paddingTop: 40, alignItems: "center" }}>
                <ActivityIndicator size="large" color={colors.primary} />
              </View>
            ) : errorSchedule ? (
              <View style={{ paddingHorizontal: 20, paddingTop: 20 }}>
                <ErrorState onRetry={() => refetchSchedule()} />
              </View>
            ) : filtered.length === 0 ? (
              <View style={{ flex: 1, alignItems: "center", paddingTop: 50, paddingHorizontal: 20 }}>
                <Calendar size={56} color={colors.gray[200]} />
                <Text style={{ fontSize: 16, fontWeight: "700", color: colors.heading, marginTop: 14 }}>
                  {counts.all === 0 ? t("schedule.noSchedule") : t("schedule.noFilterResults")}
                </Text>
              </View>
            ) : (
              <View style={{ paddingHorizontal: 20 }}>
                {filtered.map((dose) => (
                  <DoseCard
                    key={`${dose.childId}-${dose.vaccine_id}-${dose.dose_number}`}
                    dose={dose}
                  />
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </ScreenWrapper>
  )
}
