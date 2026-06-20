import { View, Text, Pressable, ScrollView, ActivityIndicator } from "react-native"
import { useTranslation } from "react-i18next"
import { router, useLocalSearchParams } from "expo-router"
import { useQuery } from "@tanstack/react-query"
import { ArrowLeft, ClipboardPlus, CalendarPlus, CircleCheck, Clock } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { getImmunizationCard } from "@/api/immunizationCards"
import { colors } from "@/constants/theme"

export default function HewChildDetailScreen() {
  const { t } = useTranslation()
  const { id } = useLocalSearchParams<{ id: string }>()

  const { data, isLoading } = useQuery({
    queryKey: ["immunization-card", id],
    queryFn: async () => {
      const res = await getImmunizationCard(id!)
      if (res.data.success) return res.data.data
      throw new Error(res.data.error)
    },
    enabled: !!id,
  })

  return (
    <ScreenWrapper>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 16,
          paddingTop: 12,
          paddingBottom: 12,
          borderBottomWidth: 1,
          borderBottomColor: colors.gray[100],
        }}
      >
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => ({
            width: 40,
            height: 40,
            borderRadius: 20,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: pressed ? colors.gray[100] : "transparent",
          })}
        >
          <ArrowLeft size={22} color={colors.gray[700]} />
        </Pressable>
        <Text style={{ flex: 1, fontSize: 17, fontWeight: "700", color: colors.heading, marginLeft: 8 }}>
          {t("hewChildDetail.title")}
        </Text>
      </View>

      {isLoading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : !data ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40 }}>
          <Text style={{ fontSize: 15, color: colors.gray[500], textAlign: "center" }}>
            {t("hewChildDetail.notFound")}
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: 40 }}>
          {/* Child header */}
          <Text style={{ fontSize: 20, fontWeight: "800", color: colors.heading }}>
            {data.child.first_name} {data.child.last_name ?? ""}
          </Text>
          <Text style={{ fontSize: 13, color: colors.gray[500], marginTop: 2, textTransform: "capitalize" }}>
            {data.child.sex} · {data.child.age_months} {t("hewChildDetail.monthsOld")}
          </Text>
          {data.caregiver && (
            <Text style={{ fontSize: 13, color: colors.gray[500], marginTop: 2 }}>
              {t("hewChildDetail.caregiver")}: {data.caregiver.full_name ?? "—"} · {data.caregiver.phone ?? "—"}
            </Text>
          )}

          {/* Summary */}
          <View
            style={{
              flexDirection: "row",
              gap: 12,
              marginTop: 16,
              marginBottom: 8,
            }}
          >
            <SummaryStat label={t("hewChildDetail.given")} value={data.summary.total_given} tint={colors.success} />
            <SummaryStat label={t("hewChildDetail.due")} value={data.summary.total_due} tint={colors.warning} />
            <SummaryStat
              label={t("hewChildDetail.coverage")}
              value={`${data.summary.completion_percentage}%`}
              tint={colors.primary}
            />
          </View>

          {/* Actions */}
          <View style={{ flexDirection: "row", gap: 12, marginTop: 12, marginBottom: 8 }}>
            <Pressable
              onPress={() => router.push(`/(main)/(hew)/record-vaccine?childId=${id}`)}
              style={({ pressed }) => ({
                flex: 1,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                borderRadius: 12,
                paddingVertical: 14,
                backgroundColor: pressed ? colors.primaryDark : colors.primary,
              })}
            >
              <ClipboardPlus size={18} color="#ffffff" />
              <Text style={{ fontSize: 14, fontWeight: "600", color: "#ffffff" }}>
                {t("hewChildDetail.recordVaccine")}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => router.push(`/(main)/(hew)/follow-ups?childId=${id}`)}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                borderRadius: 12,
                paddingVertical: 14,
                paddingHorizontal: 16,
                borderWidth: 1.5,
                borderColor: colors.primary,
                backgroundColor: pressed ? colors.primaryLight : "transparent",
              })}
            >
              <CalendarPlus size={18} color={colors.primary} />
            </Pressable>
          </View>

          {/* Given records */}
          <Text style={sectionLabel}>{t("hewChildDetail.records")}</Text>
          {data.records.length === 0 ? (
            <Text style={{ fontSize: 13, color: colors.gray[400] }}>{t("hewChildDetail.noRecords")}</Text>
          ) : (
            <View style={cardWrap}>
              {data.records.map((r, idx) => (
                <View key={`${r.vaccine_name}-${r.dose_number}`} style={rowStyle(idx, data.records.length)}>
                  <CircleCheck size={18} color={colors.success} style={{ marginRight: 10 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: "600", color: colors.gray[800] }}>
                      {r.vaccine_name} · {t("hewChildDetail.dose")} {r.dose_number}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.gray[500] }}>
                      {new Date(r.administered_on).toLocaleDateString()}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Upcoming */}
          <Text style={sectionLabel}>{t("hewChildDetail.upcoming")}</Text>
          {data.upcoming.length === 0 ? (
            <Text style={{ fontSize: 13, color: colors.gray[400] }}>{t("hewChildDetail.noUpcoming")}</Text>
          ) : (
            <View style={cardWrap}>
              {data.upcoming.map((u, idx) => (
                <View key={`${u.vaccine_name}-${u.dose_number}`} style={rowStyle(idx, data.upcoming.length)}>
                  <Clock size={18} color={colors.warning} style={{ marginRight: 10 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: "600", color: colors.gray[800] }}>
                      {u.vaccine_name} · {t("hewChildDetail.dose")} {u.dose_number}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.gray[500] }}>
                      {t("hewChildDetail.dueOn")} {new Date(u.due_date).toLocaleDateString()}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      )}
    </ScreenWrapper>
  )
}

function SummaryStat({ label, value, tint }: { label: string; value: number | string; tint: string }) {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#ffffff",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.gray[200],
        padding: 14,
        alignItems: "center",
      }}
    >
      <Text style={{ fontSize: 20, fontWeight: "800", color: tint }}>{value}</Text>
      <Text style={{ fontSize: 11, color: colors.gray[500], marginTop: 2 }}>{label}</Text>
    </View>
  )
}

const cardWrap = {
  backgroundColor: "#ffffff",
  borderRadius: 14,
  borderWidth: 1,
  borderColor: colors.gray[200],
  overflow: "hidden" as const,
}

function rowStyle(idx: number, len: number) {
  return {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: idx < len - 1 ? 1 : 0,
    borderBottomColor: colors.gray[100],
  }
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
