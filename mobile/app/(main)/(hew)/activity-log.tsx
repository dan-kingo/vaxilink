import { View, Text, Pressable, ScrollView, ActivityIndicator } from "react-native"
import { useTranslation } from "react-i18next"
import { router } from "expo-router"
import { useQuery } from "@tanstack/react-query"
import { ArrowLeft, Home, UserCheck, CircleCheck, Clock, XCircle, Ban } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { getMyActivityLog } from "@/api/activityLog"
import { colors } from "@/constants/theme"
import type { ActivityLogItem } from "@/api/activityLog"

const statusIcons: Record<string, React.ReactNode> = {
  completed: <CircleCheck size={16} color={colors.success} />,
  planned: <Clock size={16} color="#d97706" />,
  missed: <XCircle size={16} color={colors.danger} />,
  cancelled: <Ban size={16} color={colors.gray[500]} />,
}

const typeIcons: Record<string, React.ReactNode> = {
  home_visit: <Home size={18} color={colors.primary} />,
  follow_up: <UserCheck size={18} color={colors.primary} />,
}

function ActivityItem({ item }: { item: ActivityLogItem }) {
  const { t } = useTranslation()

  const statusLabel = t(`activity.${item.status}`, { defaultValue: item.status })
  const typeLabel = item.type === "home_visit" ? t("activity.homeVisit") : t("activity.followUp")

  return (
    <View
      style={{
        backgroundColor: "#ffffff",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.gray[200],
        padding: 16,
        marginBottom: 10,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            backgroundColor: colors.primaryLight,
            alignItems: "center",
            justifyContent: "center",
            marginRight: 12,
            marginTop: 2,
          }}
        >
          {typeIcons[item.type] ?? <Home size={18} color={colors.primary} />}
        </View>

        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={{ fontSize: 14, fontWeight: "600", color: colors.gray[800], flex: 1 }}>
              {typeLabel}
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              {statusIcons[item.status] ?? null}
              <Text style={{ fontSize: 12, color: colors.gray[500] }}>{statusLabel}</Text>
            </View>
          </View>

          {item.description && (
            <Text
              style={{
                fontSize: 13,
                color: colors.gray[500],
                marginTop: 4,
                lineHeight: 18,
              }}
              numberOfLines={2}
            >
              {item.description}
            </Text>
          )}

          <Text style={{ fontSize: 11, color: colors.gray[400], marginTop: 6 }}>
            {new Date(item.date).toLocaleDateString()}
          </Text>
        </View>
      </View>
    </View>
  )
}

export default function ActivityLogScreen() {
  const { t } = useTranslation()

  const { data, isLoading, error } = useQuery({
    queryKey: ["my-activity-log"],
      queryFn: async () => {
          const res = await getMyActivityLog()
          return res.data.data.data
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
          {t("activity.title")}
        </Text>
      </View>

      {isLoading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : error || !data || (Array.isArray(data) && data.length === 0) ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 20 }}>
          <Home size={48} color={colors.gray[300]} />
          <Text style={{ fontSize: 15, color: colors.gray[500], marginTop: 12, textAlign: "center" }}>
            {t("activity.noActivity")}
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 40 }}>
          {(data as ActivityLogItem[]).map((item) => (
            <ActivityItem key={item.id} item={item} />
          ))}
        </ScrollView>
      )}
    </ScreenWrapper>
  )
}
