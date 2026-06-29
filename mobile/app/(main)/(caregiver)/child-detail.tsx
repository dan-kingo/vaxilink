import React, { useState, useMemo } from "react"
import { View, Text, Image, Pressable, ScrollView, RefreshControl } from "react-native"
import { useTranslation } from "react-i18next"
import { router, useLocalSearchParams } from "expo-router"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import {
  ArrowLeft,
  Calendar,
  Syringe,
  CheckCircle2,
  Clock,
  Heart,
  Venus,
  Sparkles,
  FileText,
  ChevronDown,
  ChevronUp,
} from "lucide-react-native"
import { useChild } from "@/hooks/useChildren"
import { useChildSchedule } from "@/hooks/useSchedule"
import { LoadingState } from "@/components/LoadingState"
import { ErrorState } from "@/components/ErrorState"
import { Shimmer } from "@/components/Shimmer"
import { colors } from "@/constants/theme"

function getAge(birthDate: string) {
  const dob = new Date(birthDate)
  const today = new Date()
  let months = (today.getFullYear() - dob.getFullYear()) * 12 + (today.getMonth() - dob.getMonth())
  if (today.getDate() < dob.getDate()) months -= 1
  if (months < 1) return "Newborn"
  if (months < 12) return `${months} month${months > 1 ? "s" : ""}`
  const years = Math.floor(months / 12)
  const remMonths = months % 12
  if (remMonths === 0) return `${years} year${years > 1 ? "s" : ""}`
  return `${years} yr ${remMonths} mo`
}

function formatDate(dateStr: string) {
  const date = new Date(dateStr)
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

type StatCardProps = {
  label: string
  value: number
  color: string
  bgColor: string
  icon: typeof CheckCircle2
}

function StatCard({ label, value, color, bgColor, icon: Icon }: StatCardProps) {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#ffffff",
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.gray[200],
        padding: 14,
        alignItems: "center",
      }}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          backgroundColor: bgColor,
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 8,
        }}
      >
        <Icon size={18} color={color} />
      </View>
      <Text style={{ fontSize: 20, fontWeight: "800", color: colors.heading }}>{value}</Text>
      <Text style={{ fontSize: 12, color: colors.gray[500], marginTop: 2 }}>{label}</Text>
    </View>
  )
}

type DoseItemCardProps = {
  vaccine: string
  doseNum: number
  dueDate: string
  status: "given" | "due" | "upcoming"
  isOverdue?: boolean
  givenOn?: string
}

function DoseItemCard({ vaccine, doseNum, dueDate, status, isOverdue, givenOn }: DoseItemCardProps) {
  const borderColor = status === "given" ? colors.success : isOverdue ? colors.danger : status === "due" ? colors.warning : colors.primary
  const badgeBg = status === "given" ? "#D1FAE5" : isOverdue ? "#FEE2E2" : status === "due" ? "#FEF3C7" : "#DBEAFE"
  const badgeText = status === "given" ? "#065F46" : isOverdue ? "#991B1B" : status === "due" ? "#92400E" : "#1E40AF"
  const badgeLabel = status === "given" ? "Done" : isOverdue ? "Overdue" : status === "due" ? "Due" : "Future"

  return (
    <View
      style={{
        backgroundColor: "#ffffff",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.gray[200],
        borderLeftWidth: 3,
        borderLeftColor: borderColor,
        padding: 14,
        marginBottom: 8,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 14, fontWeight: "700", color: colors.heading }} numberOfLines={1}>
          {vaccine}
        </Text>
        <Text style={{ fontSize: 12, color: colors.gray[500], marginTop: 2 }}>
          Dose {doseNum} — {status === "given" && givenOn ? formatDate(givenOn) : formatDate(dueDate)}
        </Text>
      </View>
      <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: badgeBg, marginLeft: 8 }}>
        <Text style={{ fontSize: 11, fontWeight: "700", color: badgeText }}>{badgeLabel}</Text>
      </View>
    </View>
  )
}

function CollapsibleSection({
  title,
  count,
  defaultOpen = true,
  children,
}: {
  title: string
  count: number
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <View style={{ marginBottom: 20 }}>
      <Pressable
        onPress={() => setOpen((p) => !p)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: open ? 10 : 0,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text style={{ fontSize: 16, fontWeight: "800", color: colors.heading }}>
            {title}
          </Text>
          <View
            style={{
              minWidth: 22,
              height: 22,
              borderRadius: 11,
              backgroundColor: colors.gray[200],
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: 6,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: "700", color: colors.gray[600] }}>
              {count}
            </Text>
          </View>
        </View>
        {open ? (
          <ChevronUp size={20} color={colors.gray[400]} />
        ) : (
          <ChevronDown size={20} color={colors.gray[400]} />
        )}
      </Pressable>
      {open && children}
    </View>
  )
}

export default function ChildDetailScreen() {
  const { t } = useTranslation()
  const insets = useSafeAreaInsets()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { data: child, isLoading, isError, refetch } = useChild(id)
  const { data: schedule, isLoading: scheduleLoading, refetch: refetchSchedule } = useChildSchedule(id)

  const age = useMemo(() => (child ? getAge(child.date_of_birth) : ""), [child])

  const GenderIcon = child?.sex === "female" ? Venus : child?.sex === "male" ? Heart : Sparkles
  const genderColor = child?.sex === "female" ? "#E91E63" : child?.sex === "male" ? colors.primary : colors.gray[500]

  const initials = [child?.first_name, child?.last_name]
    .filter(Boolean)
    .map((n) => n!.charAt(0).toUpperCase())
    .join("")

  const givenCount = schedule?.filter((d) => d.status === "given").length ?? 0
  const dueCount = schedule?.filter((d) => d.status === "due").length ?? 0
  const upcomingCount = schedule?.filter((d) => d.status === "upcoming").length ?? 0
  const totalCount = schedule?.length ?? 0
  const completionPct = totalCount > 0 ? Math.round((givenCount / totalCount) * 100) : 0

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: "#F7FAFD" }}>
        <View
          style={{
            paddingTop: insets.top + 12,
            paddingBottom: 12,
            paddingHorizontal: 20,
            backgroundColor: "#ffffff",
            borderBottomWidth: 1,
            borderBottomColor: "#F1F5F9",
          }}
        >
          <Shimmer width={120} height={20} borderRadius={999} />
        </View>
        <LoadingState />
      </View>
    )
  }

  if (isError || !child) {
    return (
      <View style={{ flex: 1, backgroundColor: "#F7FAFD" }}>
        <View
          style={{
            paddingTop: insets.top + 12,
            paddingBottom: 12,
            paddingHorizontal: 20,
            backgroundColor: "#ffffff",
            borderBottomWidth: 1,
            borderBottomColor: "#F1F5F9",
          }}
        >
          <Pressable onPress={() => router.back()}>
            <ArrowLeft size={24} color={colors.heading} />
          </Pressable>
        </View>
        <ErrorState onRetry={() => refetch()} />
      </View>
    )
  }

  const dueDoses = schedule?.filter((d) => d.status === "due") ?? []
  const upcomingDoses = schedule?.filter((d) => d.status === "upcoming") ?? []
  const givenDoses = schedule?.filter((d) => d.status === "given") ?? []

  return (
    <View style={{ flex: 1, backgroundColor: "#F7FAFD" }}>
      <View
        style={{
          paddingTop: insets.top + 12,
          paddingBottom: 12,
          paddingHorizontal: 20,
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: "#ffffff",
          borderBottomWidth: 1,
          borderBottomColor: "#F1F5F9",
        }}
      >
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => ({
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor: pressed ? colors.gray[100] : "transparent",
            alignItems: "center",
            justifyContent: "center",
          })}
        >
          <ArrowLeft size={24} color={colors.heading} />
        </Pressable>
        <Text style={{ flex: 1, fontSize: 18, fontWeight: "700", color: colors.heading, marginLeft: 8 }}>
          {child.first_name}
        </Text>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={scheduleLoading}
            onRefresh={() => {
              refetch()
              refetchSchedule()
            }}
            tintColor={colors.primary}
          />
        }
      >
        <View style={{ padding: 20 }}>
          <View
            style={{
              backgroundColor: "#ffffff",
              borderRadius: 20,
              borderWidth: 1,
              borderColor: colors.gray[200],
              padding: 20,
              alignItems: "center",
              shadowColor: "#0F172A",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.04,
              shadowRadius: 8,
              elevation: 2,
              marginBottom: 20,
            }}
          >
            {child.photo_url ? (
              <Image
                source={{ uri: child.photo_url }}
                style={{ width: 80, height: 80, borderRadius: 40, marginBottom: 12 }}
              />
            ) : (
              <View
                style={{
                  width: 80,
                  height: 80,
                  borderRadius: 40,
                  backgroundColor: "#DBEAFE",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 12,
                }}
              >
                <Text style={{ fontSize: 32, fontWeight: "800", color: colors.heading }}>
                  {initials}
                </Text>
              </View>
            )}
            <Text style={{ fontSize: 22, fontWeight: "800", color: colors.heading }}>
              {[child.first_name, child.last_name].filter(Boolean).join(" ")}
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 }}>
              <Calendar size={14} color={colors.gray[400]} />
              <Text style={{ fontSize: 14, color: colors.gray[500] }}>
                {formatDate(child.date_of_birth)} — {age}
              </Text>
            </View>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                marginTop: 4,
              }}
            >
              <GenderIcon size={14} color={genderColor} />
              <Text style={{ fontSize: 14, color: colors.gray[500], fontWeight: "500" }}>
                {child.sex.charAt(0).toUpperCase() + child.sex.slice(1)}
              </Text>
            </View>

            <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
              <Pressable
                onPress={() => router.push(`/immunization-card/${child.id}`)}
                style={({ pressed }) => ({
                  flex: 1,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  backgroundColor: pressed ? colors.primaryDark : colors.primary,
                  paddingHorizontal: 16,
                  paddingVertical: 10,
                  borderRadius: 12,
                })}
              >
                <FileText size={16} color="#ffffff" />
                <Text style={{ fontSize: 14, fontWeight: "700", color: "#ffffff" }}>
                  {t("children.viewImmunizationCard")}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => router.push(`/(main)/(caregiver)/child-edit?id=${child.id}`)}
                style={({ pressed }) => ({
                  paddingHorizontal: 16,
                  paddingVertical: 10,
                  borderRadius: 12,
                  borderWidth: 1.5,
                  borderColor: colors.primary,
                  backgroundColor: pressed ? colors.primaryLight : "transparent",
                  alignItems: "center",
                  justifyContent: "center",
                })}
              >
                <Text style={{ fontSize: 14, fontWeight: "700", color: colors.primary }}>
                  Edit
                </Text>
              </Pressable>
            </View>
          </View>

          <View
            style={{
              flexDirection: "row",
              gap: 12,
              marginBottom: 20,
            }}
          >
            <StatCard
              label="Given"
              value={givenCount}
              color={colors.success}
              bgColor="#D1FAE5"
              icon={CheckCircle2}
            />
            <StatCard
              label="Due"
              value={dueCount}
              color={colors.warning}
              bgColor="#FEF3C7"
              icon={Clock}
            />
            <StatCard
              label="Upcoming"
              value={upcomingCount}
              color={colors.primary}
              bgColor="#DBEAFE"
              icon={Syringe}
            />
          </View>

          {completionPct > 0 && (
            <View
              style={{
                backgroundColor: "#ffffff",
                borderRadius: 16,
                borderWidth: 1,
                borderColor: colors.gray[200],
                padding: 16,
                marginBottom: 20,
              }}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 8 }}>
                <Text style={{ fontSize: 14, fontWeight: "600", color: colors.gray[700] }}>
                  {t("children.completionProgress")}
                </Text>
                <Text style={{ fontSize: 14, fontWeight: "700", color: colors.primary }}>
                  {completionPct}%
                </Text>
              </View>
              <View
                style={{
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: colors.gray[100],
                  overflow: "hidden",
                }}
              >
                <View
                  style={{
                    height: "100%",
                    width: `${completionPct}%`,
                    borderRadius: 4,
                    backgroundColor: colors.primary,
                  }}
                />
              </View>
            </View>
          )}

          {dueDoses.length > 0 && (
            <CollapsibleSection title="Due Now" count={dueDoses.length} defaultOpen>
              {dueDoses.map((dose, idx) => (
                <DoseItemCard
                  key={`due-${idx}`}
                  vaccine={dose.vaccine_name}
                  doseNum={dose.dose_number}
                  dueDate={dose.due_date}
                  status="due"
                  isOverdue={dose.is_overdue}
                />
              ))}
            </CollapsibleSection>
          )}

          {upcomingDoses.length > 0 && (
            <CollapsibleSection title="Upcoming" count={upcomingDoses.length} defaultOpen>
              {upcomingDoses.map((dose, idx) => (
                <DoseItemCard
                  key={`upcoming-${idx}`}
                  vaccine={dose.vaccine_name}
                  doseNum={dose.dose_number}
                  dueDate={dose.due_date}
                  status="upcoming"
                />
              ))}
            </CollapsibleSection>
          )}

          {givenDoses.length > 0 && (
            <CollapsibleSection title="Completed" count={givenDoses.length} defaultOpen={false}>
              {givenDoses.slice(0, 20).map((dose, idx) => (
                <DoseItemCard
                  key={`given-${idx}`}
                  vaccine={dose.vaccine_name}
                  doseNum={dose.dose_number}
                  dueDate={dose.due_date}
                  status="given"
                  givenOn={dose.given_on || undefined}
                />
              ))}
            </CollapsibleSection>
          )}
        </View>
      </ScrollView>
    </View>
  )
}
