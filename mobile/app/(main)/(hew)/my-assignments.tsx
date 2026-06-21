import { View, Text, Pressable, ScrollView, ActivityIndicator } from "react-native"
import { useTranslation } from "react-i18next"
import { router } from "expo-router"
import { useQuery } from "@tanstack/react-query"
import { ArrowLeft, ClipboardList, Users, MapPin, CircleCheck, CircleX } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { getMyKebeleAssignments, getMyCaregiverAssignments } from "@/api/hews"
import { colors } from "@/constants/theme"
import type { HewKebeleAssignment, HewCaregiverAssignment } from "@/api/hews"

function KebeleAssignmentsCard({ assignments }: { assignments: HewKebeleAssignment[] }) {
  const { t } = useTranslation()

  if (assignments.length === 0) {
    return (
      <View
        style={{
          backgroundColor: "#ffffff",
          borderRadius: 14,
          borderWidth: 1,
          borderColor: colors.gray[200],
          padding: 24,
          alignItems: "center",
          marginBottom: 24,
        }}
      >
        <MapPin size={32} color={colors.gray[300]} />
        <Text style={{ fontSize: 14, color: colors.gray[500], marginTop: 8 }}>
          {t("assignments.noKebeleAssignments")}
        </Text>
      </View>
    )
  }

  return (
    <View
      style={{
        backgroundColor: "#ffffff",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.gray[200],
        overflow: "hidden",
        marginBottom: 24,
      }}
    >
      {assignments.map((a, idx) => (
        <View
          key={a.id}
          style={{
            flexDirection: "row",
            alignItems: "center",
            paddingVertical: 14,
            paddingHorizontal: 16,
            borderBottomWidth: idx < assignments.length - 1 ? 1 : 0,
            borderBottomColor: colors.gray[100],
          }}
        >
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: a.is_primary ? colors.primaryLight : colors.gray[100],
              alignItems: "center",
              justifyContent: "center",
              marginRight: 12,
            }}
          >
            <MapPin size={18} color={a.is_primary ? colors.primary : colors.gray[500]} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, fontWeight: "600", color: colors.gray[800] }}>
              {a.kebele_name ?? `${a.kebele_id.slice(0, 8)}...`}
            </Text>
            {a.is_primary && (
              <Text style={{ fontSize: 12, color: colors.primary, fontWeight: "500" }}>
                {t("assignments.primary")}
              </Text>
            )}
          </View>
        </View>
      ))}
    </View>
  )
}

function CaregiverAssignmentsCard({ assignments }: { assignments: HewCaregiverAssignment[] }) {
  const { t } = useTranslation()

  if (assignments.length === 0) {
    return (
      <View
        style={{
          backgroundColor: "#ffffff",
          borderRadius: 14,
          borderWidth: 1,
          borderColor: colors.gray[200],
          padding: 24,
          alignItems: "center",
          marginBottom: 24,
        }}
      >
        <Users size={32} color={colors.gray[300]} />
        <Text style={{ fontSize: 14, color: colors.gray[500], marginTop: 8 }}>
          {t("assignments.noCaregiverAssignments")}
        </Text>
      </View>
    )
  }

  return (
    <View
      style={{
        backgroundColor: "#ffffff",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.gray[200],
        overflow: "hidden",
        marginBottom: 24,
      }}
    >
      {assignments.map((a, idx) => (
        <View
          key={a.id}
          style={{
            flexDirection: "row",
            alignItems: "center",
            paddingVertical: 14,
            paddingHorizontal: 16,
            borderBottomWidth: idx < assignments.length - 1 ? 1 : 0,
            borderBottomColor: colors.gray[100],
          }}
        >
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: colors.primaryLight,
              alignItems: "center",
              justifyContent: "center",
              marginRight: 12,
            }}
          >
            <Users size={18} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, fontWeight: "600", color: colors.gray[800] }}>
              {a.caregiver_name ?? `${a.caregiver_profile_id.slice(0, 8)}...`}
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 }}>
              {a.status === "active" ? (
                <CircleCheck size={12} color={colors.success} />
              ) : (
                <CircleX size={12} color={colors.danger} />
              )}
              <Text
                style={{
                  fontSize: 12,
                  color: a.status === "active" ? colors.success : colors.gray[500],
                }}
              >
                {a.status === "active" ? t("assignments.active") : t("assignments.inactive")}
              </Text>
            </View>
          </View>
        </View>
      ))}
    </View>
  )
}

export default function MyAssignmentsScreen() {
  const { t } = useTranslation()

  const kebeleQuery = useQuery({
    queryKey: ["my-kebele-assignments"],
    queryFn: async () => {
      const res = await getMyKebeleAssignments()
      if (res.data.success) return res.data.data
      throw new Error(res.data.error)
    },
  })

  const caregiverQuery = useQuery({
    queryKey: ["my-caregiver-assignments"],
    queryFn: async () => {
      const res = await getMyCaregiverAssignments()
      if (res.data.success) return res.data.data
      throw new Error(res.data.error)
    },
  })

  const isLoading = kebeleQuery.isLoading || caregiverQuery.isLoading

  return (
    <ScreenWrapper>
      {/* Header */}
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
        <Text
          style={{
            flex: 1,
            fontSize: 17,
            fontWeight: "700",
            color: colors.heading,
            marginLeft: 8,
          }}
        >
          {t("assignments.title")}
        </Text>
      </View>

      {isLoading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 40 }}>
          <Text
            style={{
              fontSize: 13,
              fontWeight: "700",
              color: colors.gray[500],
              textTransform: "uppercase",
              letterSpacing: 0.5,
              marginBottom: 12,
            }}
          >
            {t("assignments.kebeleAssignments")}
          </Text>
          <KebeleAssignmentsCard assignments={kebeleQuery.data ?? []} />

          <Text
            style={{
              fontSize: 13,
              fontWeight: "700",
              color: colors.gray[500],
              textTransform: "uppercase",
              letterSpacing: 0.5,
              marginBottom: 12,
            }}
          >
            {t("assignments.caregiverAssignments")}
          </Text>
          <CaregiverAssignmentsCard assignments={caregiverQuery.data ?? []} />
        </ScrollView>
      )}
    </ScreenWrapper>
  )
}
