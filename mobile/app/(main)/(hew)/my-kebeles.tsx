import { View, Text, Pressable, ScrollView, ActivityIndicator } from "react-native"
import { useTranslation } from "react-i18next"
import { router } from "expo-router"
import { useQuery } from "@tanstack/react-query"
import { ArrowLeft, MapPin, Star, Calendar } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { getMyKebeleAssignments } from "@/api/hews"
import { colors } from "@/constants/theme"
import type { HewKebeleAssignment } from "@/api/hews"

function KebeleItem({ assignment }: { assignment: HewKebeleAssignment }) {
  const { t } = useTranslation()

  const startDate = assignment.starts_on
    ? new Date(assignment.starts_on).toLocaleDateString()
    : "—"
  const endDate = assignment.ends_on
    ? new Date(assignment.ends_on).toLocaleDateString()
    : "—"

  return (
    <View
      style={{
        backgroundColor: "#ffffff",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.gray[200],
        padding: 16,
        marginBottom: 12,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: assignment.is_primary ? colors.primaryLight : colors.gray[100],
            alignItems: "center",
            justifyContent: "center",
            marginRight: 12,
          }}
        >
          <MapPin size={20} color={assignment.is_primary ? colors.primary : colors.gray[500]} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: "600", color: colors.gray[800] }}>
            {assignment.kebele_name ?? `${assignment.kebele_id.slice(0, 8)}...`}
          </Text>
          {assignment.is_primary && (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 }}>
              <Star size={12} color={colors.primary} />
              <Text style={{ fontSize: 12, color: colors.primary, fontWeight: "500" }}>
                {t("kebeles.primary")}
              </Text>
            </View>
          )}
        </View>
      </View>

      <View style={{ flexDirection: "row", gap: 16, paddingLeft: 52 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Calendar size={14} color={colors.gray[400]} />
          <Text style={{ fontSize: 12, color: colors.gray[500] }}>
            {t("kebeles.startsOn")}: {startDate}
          </Text>
        </View>
        {assignment.ends_on && (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Calendar size={14} color={colors.gray[400]} />
            <Text style={{ fontSize: 12, color: colors.gray[500] }}>
              {t("kebeles.endsOn")}: {endDate}
            </Text>
          </View>
        )}
      </View>
    </View>
  )
}

export default function MyKebelesScreen() {
  const { t } = useTranslation()

  const { data, isLoading, error } = useQuery({
    queryKey: ["my-kebele-assignments"],
    queryFn: async () => {
      const res = await getMyKebeleAssignments()
      if (res.data.success) return res.data.data
      throw new Error(res.data.error)
    },
  })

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
          {t("kebeles.title")}
        </Text>
      </View>

      {isLoading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : error || !data || data.length === 0 ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 20 }}>
          <MapPin size={48} color={colors.gray[300]} />
          <Text style={{ fontSize: 15, color: colors.gray[500], marginTop: 12, textAlign: "center" }}>
            {t("kebeles.noKebeles")}
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 40 }}>
          {data.map((a) => (
            <KebeleItem key={a.id} assignment={a} />
          ))}
        </ScrollView>
      )}
    </ScreenWrapper>
  )
}
