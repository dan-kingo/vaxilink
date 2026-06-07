import { View, Text, Pressable, ScrollView, ActivityIndicator } from "react-native"
import { useTranslation } from "react-i18next"
import { router } from "expo-router"
import { useQuery } from "@tanstack/react-query"
import { ArrowLeft, MessageSquareText, Clock, CheckCircle2, AlertCircle, XCircle } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { getMyFeedbackHistory } from "@/api/feedback"
import { useAuthStore } from "@/store/authStore"
import { colors } from "@/constants/theme"
import type { FeedbackItem } from "@/api/feedback"

const statusConfig: Record<string, { icon: React.ReactNode; color: string; labelKey: string }> = {
  open: { icon: <AlertCircle size={16} color="#d97706" />, color: "#d97706", labelKey: "feedbackHistory.open" },
  in_review: { icon: <Clock size={16} color={colors.primary} />, color: colors.primary, labelKey: "feedbackHistory.inReview" },
  resolved: { icon: <CheckCircle2 size={16} color={colors.success} />, color: colors.success, labelKey: "feedbackHistory.resolved" },
  dismissed: { icon: <XCircle size={16} color={colors.gray[500]} />, color: colors.gray[500], labelKey: "feedbackHistory.dismissed" },
}

function FeedbackCard({ item }: { item: FeedbackItem }) {
  const { t } = useTranslation()
  const config = statusConfig[item.status] ?? statusConfig.open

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
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
        <View style={{ flex: 1, marginRight: 12 }}>
          <Text style={{ fontSize: 15, fontWeight: "600", color: colors.gray[800] }} numberOfLines={1}>
            {item.subject}
          </Text>
          <Text style={{ fontSize: 12, color: colors.gray[500], marginTop: 2 }}>
            {item.category}
          </Text>
        </View>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
            backgroundColor: config.color + "15",
            borderRadius: 8,
            paddingVertical: 4,
            paddingHorizontal: 8,
          }}
        >
          {config.icon}
          <Text style={{ fontSize: 11, fontWeight: "600", color: config.color }}>
            {t(config.labelKey)}
          </Text>
        </View>
      </View>

      <Text
        style={{
          fontSize: 13,
          color: colors.gray[600],
          lineHeight: 18,
        }}
        numberOfLines={3}
      >
        {item.message}
      </Text>

      <Text style={{ fontSize: 11, color: colors.gray[400], marginTop: 8 }}>
        {t("feedbackHistory.submittedOn")}: {new Date(item.created_at).toLocaleDateString()}
      </Text>
    </View>
  )
}

export default function FeedbackHistoryScreen() {
  const { t } = useTranslation()
  const profile = useAuthStore((s) => s.profile)

  const { data, isLoading, error } = useQuery({
    queryKey: ["my-feedback-history"],
      queryFn: async () => {
          const res = await getMyFeedbackHistory(profile!.id)
          return res.data.data.data
        },
    enabled: !!profile?.id,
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
          {t("feedbackHistory.title")}
        </Text>
      </View>

      {isLoading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : error || !data || (Array.isArray(data) && data.length === 0) ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 20 }}>
          <MessageSquareText size={48} color={colors.gray[300]} />
          <Text style={{ fontSize: 15, color: colors.gray[500], marginTop: 12, textAlign: "center" }}>
            {t("feedbackHistory.noFeedback")}
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 40 }}>
          {(data as FeedbackItem[]).map((item) => (
            <FeedbackCard key={item.id} item={item} />
          ))}
        </ScrollView>
      )}
    </ScreenWrapper>
  )
}
