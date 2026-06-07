import { useState } from "react"
import { View, Text, Pressable, ScrollView, ActivityIndicator, TextInput, Modal, KeyboardAvoidingView, Platform } from "react-native"
import { useTranslation } from "react-i18next"
import { router } from "expo-router"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { ArrowLeft, MessageSquareText, Clock, CheckCircle2, AlertCircle, XCircle, Plus, Send, ChevronDown } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { Shimmer } from "@/components/Shimmer"
import { getMyFeedbackHistory, submitFeedback } from "@/api/feedback"
import { useAuthStore } from "@/store/authStore"
import { colors } from "@/constants/theme"
import type { FeedbackItem } from "@/api/feedback"

function FeedbackCardShimmer() {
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
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 12 }}>
        <Shimmer width="60%" height={18} borderRadius={999} />
        <Shimmer width={70} height={24} borderRadius={8} />
      </View>
      <View style={{ gap: 6, marginBottom: 12 }}>
        <Shimmer width="100%" height={14} borderRadius={999} />
        <Shimmer width="80%" height={14} borderRadius={999} />
      </View>
      <Shimmer width="40%" height={12} borderRadius={999} />
    </View>
  )
}

const statusConfig: Record<string, { icon: React.ReactNode; color: string; labelKey: string }> = {
  open: { icon: <AlertCircle size={16} color="#d97706" />, color: "#d97706", labelKey: "feedbackHistory.open" },
  in_review: { icon: <Clock size={16} color={colors.primary} />, color: colors.primary, labelKey: "feedbackHistory.inReview" },
  resolved: { icon: <CheckCircle2 size={16} color={colors.success} />, color: colors.success, labelKey: "feedbackHistory.resolved" },
  dismissed: { icon: <XCircle size={16} color={colors.gray[500]} />, color: colors.gray[500], labelKey: "feedbackHistory.dismissed" },
}

const FEEDBACK_CATEGORIES = [
  "App Issue",
  "Vaccination Concern",
  "Account Problem",
  "Feature Request",
  "Content Feedback",
  "Other",
]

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
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [showCategoryPicker, setShowCategoryPicker] = useState(false)
  const [category, setCategory] = useState("")
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")

  const { data, isLoading, error } = useQuery({
    queryKey: ["my-feedback-history"],
    queryFn: async () => {
      const res = await getMyFeedbackHistory(profile!.id)
      return res.data.data.data
    },
    enabled: !!profile?.id,
  })

  const submitMutation = useMutation({
    mutationFn: () => submitFeedback({ category, subject, message }),
    onSuccess: () => {
      setShowForm(false)
      setCategory("")
      setSubject("")
      setMessage("")
      queryClient.invalidateQueries({ queryKey: ["my-feedback-history"] })
    },
  })

  const canSubmit = category.trim() && subject.trim() && message.trim() && !submitMutation.isPending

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
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 100 }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <FeedbackCardShimmer key={i} />
          ))}
        </ScrollView>
      ) : error || !data || (Array.isArray(data) && data.length === 0) ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 20 }}>
          <MessageSquareText size={48} color={colors.gray[300]} />
          <Text style={{ fontSize: 15, color: colors.gray[500], marginTop: 12, textAlign: "center" }}>
            {t("feedbackHistory.noFeedback")}
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 100 }}>
          {(data as FeedbackItem[]).map((item) => (
            <FeedbackCard key={item.id} item={item} />
          ))}
        </ScrollView>
      )}

      {/* New Feedback FAB */}
      <Pressable
        onPress={() => setShowForm(true)}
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
          shadowColor: colors.primary,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.35,
          shadowRadius: 8,
          elevation: 8,
        })}
      >
        <Plus size={28} color="#ffffff" />
      </Pressable>

      {/* New Feedback Modal */}
      <Modal visible={showForm} transparent animationType="slide" onRequestClose={() => setShowForm(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.4)" }}>
            <View
              style={{
                flex: 1,
                backgroundColor: "#E8F0FE",
                marginTop: 60,
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
                paddingTop: 20,
                paddingHorizontal: 20,
              }}
            >
              {/* Modal Header */}
              <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 20 }}>
                <Text style={{ flex: 1, fontSize: 18, fontWeight: "700", color: colors.heading }}>
                  New Feedback
                </Text>
                <Pressable
                  onPress={() => setShowForm(false)}
                  style={({ pressed }) => ({
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: pressed ? colors.gray[100] : "transparent",
                  })}
                >
                  <XCircle size={22} color={colors.gray[500]} />
                </Pressable>
              </View>

              <ScrollView
                contentContainerStyle={{ paddingBottom: 40 }}
                keyboardShouldPersistTaps="handled"
              >
                {/* Category */}
                <Text style={{ fontSize: 13, fontWeight: "600", color: colors.gray[500], marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 }}>
                  Category
                </Text>
                <Pressable
                  onPress={() => setShowCategoryPicker(true)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: "#ffffff",
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: colors.gray[200],
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    marginBottom: 20,
                  }}
                >
                  <Text
                    style={{
                      flex: 1,
                      fontSize: 15,
                      color: category ? colors.gray[800] : colors.gray[400],
                    }}
                  >
                    {category || "Select a category"}
                  </Text>
                  <ChevronDown size={18} color={colors.gray[400]} />
                </Pressable>

                {showCategoryPicker && (
                  <Modal transparent animationType="fade" onRequestClose={() => setShowCategoryPicker(false)}>
                    <Pressable
                      style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "center", paddingHorizontal: 32 }}
                      onPress={() => setShowCategoryPicker(false)}
                    >
                      <Pressable
                        style={{ backgroundColor: "#ffffff", borderRadius: 16, paddingVertical: 8 }}
                        onPress={() => {}}
                      >
                        {FEEDBACK_CATEGORIES.map((cat) => (
                          <Pressable
                            key={cat}
                            onPress={() => { setCategory(cat); setShowCategoryPicker(false) }}
                            style={{ paddingVertical: 14, paddingHorizontal: 20 }}
                          >
                            <Text
                              style={{
                                fontSize: 16,
                                color: category === cat ? colors.primary : colors.gray[700],
                                fontWeight: category === cat ? "600" : "400",
                              }}
                            >
                              {cat}
                            </Text>
                          </Pressable>
                        ))}
                      </Pressable>
                    </Pressable>
                  </Modal>
                )}

                {/* Subject */}
                <Text style={{ fontSize: 13, fontWeight: "600", color: colors.gray[500], marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 }}>
                  Subject
                </Text>
                <TextInput
                  value={subject}
                  onChangeText={setSubject}
                  placeholder="Brief title for your feedback"
                  placeholderTextColor={colors.gray[400]}
                  style={{
                    backgroundColor: "#ffffff",
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: colors.gray[200],
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    fontSize: 15,
                    color: colors.gray[800],
                    marginBottom: 20,
                  }}
                />

                {/* Message */}
                <Text style={{ fontSize: 13, fontWeight: "600", color: colors.gray[500], marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 }}>
                  Message
                </Text>
                <TextInput
                  value={message}
                  onChangeText={setMessage}
                  placeholder="Describe your feedback in detail"
                  placeholderTextColor={colors.gray[400]}
                  multiline
                  numberOfLines={6}
                  textAlignVertical="top"
                  style={{
                    backgroundColor: "#ffffff",
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: colors.gray[200],
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    fontSize: 15,
                    color: colors.gray[800],
                    minHeight: 150,
                    marginBottom: 24,
                  }}
                />

                {/* Submit Button */}
                <Pressable
                  onPress={() => submitMutation.mutate()}
                  disabled={!canSubmit}
                  style={({ pressed }) => ({
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    borderRadius: 12,
                    paddingVertical: 16,
                    backgroundColor: !canSubmit ? colors.gray[300] : pressed ? colors.primaryDark : colors.primary,
                  })}
                >
                  {submitMutation.isPending ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Send size={20} color="#ffffff" />
                  )}
                  <Text style={{ fontSize: 16, fontWeight: "600", color: "#ffffff" }}>
                    {submitMutation.isPending ? "Submitting..." : "Submit Feedback"}
                  </Text>
                </Pressable>
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScreenWrapper>
  )
}
