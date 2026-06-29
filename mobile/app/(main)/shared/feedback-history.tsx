import { useState } from "react"
import { View, Text, Pressable, ScrollView, ActivityIndicator, TextInput, Modal, KeyboardAvoidingView, Platform, Image, Alert } from "react-native"
import { useTranslation } from "react-i18next"
import { router } from "expo-router"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { ArrowLeft, MessageSquareText, Clock, CheckCircle2, AlertCircle, XCircle, Plus, Send, ChevronDown, Edit3, Trash2, Download, Paperclip } from "lucide-react-native"
import { File, Paths } from "expo-file-system"
import * as Sharing from "expo-sharing"
import { ScreenWrapper } from "@/components/layout"
import { useBottomSpacing } from "@/hooks/useBottomSpacing"
import { Shimmer } from "@/components/Shimmer"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { VideoAttachment } from "@/components/VideoAttachment"
import { getMyFeedbackHistory, getFeedbackById, submitFeedback, updateFeedback, deleteFeedback } from "@/api/feedback"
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

function isImageType(contentType: string | null): boolean {
  if (!contentType) return false
  return contentType.startsWith("image/")
}

function isVideoType(contentType: string | null): boolean {
  if (!contentType) return false
  return contentType.startsWith("video/")
}

function isPdfType(contentType: string | null, fileName: string): boolean {
  if (contentType === "application/pdf") return true
  return fileName.toLowerCase().endsWith(".pdf")
}

function formatFileSize(bytes: number): string {
  if (!bytes) return "0 B"
  const units = ["B", "KB", "MB", "GB"]
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)))
  const value = bytes / Math.pow(1024, i)
  return `${value.toFixed(value >= 10 || i === 0 ? 0 : 1)} ${units[i]}`
}

async function downloadAndOpen(url: string, fileName: string) {
  try {
    const download = await File.downloadFileAsync(url, new File(Paths.cache, fileName))
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(download.uri, {
        mimeType: "application/octet-stream",
        dialogTitle: fileName,
      })
    } else {
      Alert.alert("Download complete", `File saved to: ${download.uri}`)
    }
  } catch {
    Alert.alert("Download failed", "Could not download the file. Check your connection and try again.")
  }
}

const statusConfig: Record<string, { icon: React.ReactNode; color: string; labelKey: string }> = {
  new: { icon: <AlertCircle size={16} color="#d97706" />, color: "#d97706", labelKey: "feedbackHistory.new" },
  pending: { icon: <Clock size={16} color={colors.primary} />, color: colors.primary, labelKey: "feedbackHistory.pending" },
  in_progress: { icon: <Clock size={16} color={colors.primary} />, color: colors.primary, labelKey: "feedbackHistory.inProgress" },
  resolved: { icon: <CheckCircle2 size={16} color={colors.success} />, color: colors.success, labelKey: "feedbackHistory.resolved" },
}

const FEEDBACK_CATEGORIES = [
  "App Issue",
  "Vaccination Concern",
  "Account Problem",
  "Feature Request",
  "Content Feedback",
  "Other",
]

const CATEGORY_COLORS: Record<string, string> = {
  "App Issue": "#2563eb",
  "Vaccination Concern": "#059669",
  "Account Problem": "#d97706",
  "Feature Request": "#7c3aed",
  "Content Feedback": "#0891b2",
  "Other": "#6b7280",
}

function FeedbackCard({ item, onPress }: { item: FeedbackItem; onPress: () => void }) {
  const { t } = useTranslation()
  const config = statusConfig[item.status] ?? statusConfig.new
  const badgeColor = CATEGORY_COLORS[item.category] ?? colors.gray[500]
  const truncated = item.message.length > 100 ? item.message.slice(0, 100) + "..." : item.message

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: pressed ? colors.gray[50] : "#ffffff",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.gray[200],
        padding: 16,
        marginBottom: 10,
      })}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
        <View style={{ flex: 1, marginRight: 12 }}>
          <Text style={{ fontSize: 15, fontWeight: "600", color: colors.gray[800] }} numberOfLines={1}>
            {item.subject}
          </Text>
          <View style={{ flexDirection: "row", gap: 6, marginTop: 6 }}>
            <View
              style={{
                borderRadius: 6,
                paddingVertical: 2,
                paddingHorizontal: 8,
                backgroundColor: badgeColor + "15",
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: "600", color: badgeColor }}>
                {item.category}
              </Text>
            </View>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 3,
                borderRadius: 6,
                paddingVertical: 2,
                paddingHorizontal: 6,
                backgroundColor: config.color + "15",
              }}
            >
              {config.icon}
              <Text style={{ fontSize: 10, fontWeight: "600", color: config.color }}>
                {t(config.labelKey)}
              </Text>
            </View>
          </View>
        </View>
      </View>

      <Text
        style={{
          fontSize: 13,
          color: colors.gray[600],
          lineHeight: 18,
        }}
      >
        {truncated}
      </Text>

      <Text style={{ fontSize: 11, color: colors.gray[400], marginTop: 8 }}>
        {t("feedbackHistory.submittedOn")}: {new Date(item.created_at).toLocaleDateString()}
      </Text>
    </Pressable>
  )
}

export default function FeedbackHistoryScreen() {
  const { t } = useTranslation()
  const { screenSpacing } = useBottomSpacing()
  const profile = useAuthStore((s) => s.profile)
  const queryClient = useQueryClient()

  /* --- new feedback state --- */
  const [showForm, setShowForm] = useState(false)
  const [showCategoryPicker, setShowCategoryPicker] = useState(false)
  const [category, setCategory] = useState("")
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")

  /* --- edit feedback state --- */
  const [editingItem, setEditingItem] = useState<FeedbackItem | null>(null)
  const [editCategory, setEditCategory] = useState("")
  const [editSubject, setEditSubject] = useState("")
  const [editMessage, setEditMessage] = useState("")
  const [showEditCategoryPicker, setShowEditCategoryPicker] = useState(false)

  /* --- detail view state --- */
  const [detailItem, setDetailItem] = useState<FeedbackItem | null>(null)

  /* --- delete feedback state --- */
  const [deletingItem, setDeletingItem] = useState<FeedbackItem | null>(null)

  const { data, isLoading, error } = useQuery({
    queryKey: ["my-feedback-history"],
    queryFn: async () => {
      const res = await getMyFeedbackHistory(profile!.id)
      return res.data.data.data
    },
    enabled: !!profile?.id,
  })

  /* --- detail thread (messages + status history) --- */
  const { data: detail, isLoading: detailLoading } = useQuery({
    queryKey: ["feedback-detail", detailItem?.id],
    queryFn: async () => {
      const res = await getFeedbackById(detailItem!.id)
      return res.data.data
    },
    enabled: !!detailItem?.id,
  })

  /* --- mutations --- */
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

  const updateMutation = useMutation({
    mutationFn: () => updateFeedback(editingItem!.id, { category: editCategory, subject: editSubject, message: editMessage }),
    onSuccess: () => {
      setEditingItem(null)
      setEditCategory("")
      setEditSubject("")
      setEditMessage("")
      queryClient.invalidateQueries({ queryKey: ["my-feedback-history"] })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: () => deleteFeedback(deletingItem!.id),
    onSuccess: () => {
      setDeletingItem(null)
      queryClient.invalidateQueries({ queryKey: ["my-feedback-history"] })
    },
  })

  const canSubmit = category.trim() && subject.trim() && message.trim() && !submitMutation.isPending
  const canUpdate = editCategory.trim() && editSubject.trim() && editMessage.trim() && !updateMutation.isPending

  const handleEdit = (item: FeedbackItem) => {
    setEditingItem(item)
    setEditCategory(item.category)
    setEditSubject(item.subject)
    setEditMessage(item.message)
  }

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
            <FeedbackCard
              key={item.id}
              item={item}
              onPress={() => setDetailItem(item)}
            />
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

      {/* ── New Feedback Modal ── */}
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
              <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 20 }}>
                <Text style={{ flex: 1, fontSize: 18, fontWeight: "700", color: colors.heading }}>
                  {t("feedbackHistory.newFeedback")}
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

              <ScrollView contentContainerStyle={{ paddingBottom: screenSpacing }} keyboardShouldPersistTaps="handled">
                <Text style={{ fontSize: 13, fontWeight: "600", color: colors.gray[500], marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 }}>
                  {t("feedbackHistory.category")}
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
                  <Text style={{ flex: 1, fontSize: 15, color: category ? colors.gray[800] : colors.gray[400] }}>
                    {category || t("feedbackHistory.selectCategory")}
                  </Text>
                  <ChevronDown size={18} color={colors.gray[400]} />
                </Pressable>

                {showCategoryPicker && (
                  <Modal transparent animationType="fade" onRequestClose={() => setShowCategoryPicker(false)}>
                    <Pressable
                      style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "center", paddingHorizontal: 32 }}
                      onPress={() => setShowCategoryPicker(false)}
                    >
                      <Pressable style={{ backgroundColor: "#ffffff", borderRadius: 16, paddingVertical: 8 }} onPress={() => {}}>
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

                <Text style={{ fontSize: 13, fontWeight: "600", color: colors.gray[500], marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 }}>
                  {t("feedbackHistory.subject")}
                </Text>
                <TextInput
                  value={subject}
                  onChangeText={setSubject}
                  placeholder={t("feedbackHistory.subjectPlaceholder")}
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

                <Text style={{ fontSize: 13, fontWeight: "600", color: colors.gray[500], marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 }}>
                  {t("feedbackHistory.message")}
                </Text>
                <TextInput
                  value={message}
                  onChangeText={setMessage}
                  placeholder={t("feedbackHistory.messagePlaceholder")}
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
                    {submitMutation.isPending ? t("feedbackHistory.submitting") : t("feedbackHistory.submit")}
                  </Text>
                </Pressable>
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── Edit Feedback Modal ── */}
      <Modal visible={!!editingItem} transparent animationType="slide" onRequestClose={() => setEditingItem(null)}>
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
              <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 20 }}>
                <Text style={{ flex: 1, fontSize: 18, fontWeight: "700", color: colors.heading }}>
                  {t("feedbackHistory.editFeedback")}
                </Text>
                <Pressable
                  onPress={() => setEditingItem(null)}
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

              <ScrollView contentContainerStyle={{ paddingBottom: screenSpacing }} keyboardShouldPersistTaps="handled">
                <Text style={{ fontSize: 13, fontWeight: "600", color: colors.gray[500], marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 }}>
                  {t("feedbackHistory.category")}
                </Text>
                <Pressable
                  onPress={() => setShowEditCategoryPicker(true)}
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
                  <Text style={{ flex: 1, fontSize: 15, color: editCategory ? colors.gray[800] : colors.gray[400] }}>
                    {editCategory || t("feedbackHistory.selectCategory")}
                  </Text>
                  <ChevronDown size={18} color={colors.gray[400]} />
                </Pressable>

                {showEditCategoryPicker && (
                  <Modal transparent animationType="fade" onRequestClose={() => setShowEditCategoryPicker(false)}>
                    <Pressable
                      style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "center", paddingHorizontal: 32 }}
                      onPress={() => setShowEditCategoryPicker(false)}
                    >
                      <Pressable style={{ backgroundColor: "#ffffff", borderRadius: 16, paddingVertical: 8 }} onPress={() => {}}>
                        {FEEDBACK_CATEGORIES.map((cat) => (
                          <Pressable
                            key={cat}
                            onPress={() => { setEditCategory(cat); setShowEditCategoryPicker(false) }}
                            style={{ paddingVertical: 14, paddingHorizontal: 20 }}
                          >
                            <Text
                              style={{
                                fontSize: 16,
                                color: editCategory === cat ? colors.primary : colors.gray[700],
                                fontWeight: editCategory === cat ? "600" : "400",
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

                <Text style={{ fontSize: 13, fontWeight: "600", color: colors.gray[500], marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 }}>
                  {t("feedbackHistory.subject")}
                </Text>
                <TextInput
                  value={editSubject}
                  onChangeText={setEditSubject}
                  placeholder={t("feedbackHistory.subjectPlaceholder")}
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

                <Text style={{ fontSize: 13, fontWeight: "600", color: colors.gray[500], marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 }}>
                  {t("feedbackHistory.message")}
                </Text>
                <TextInput
                  value={editMessage}
                  onChangeText={setEditMessage}
                  placeholder={t("feedbackHistory.messagePlaceholder")}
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

                <Pressable
                  onPress={() => updateMutation.mutate()}
                  disabled={!canUpdate}
                  style={({ pressed }) => ({
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    borderRadius: 12,
                    paddingVertical: 16,
                    backgroundColor: !canUpdate ? colors.gray[300] : pressed ? colors.primaryDark : colors.primary,
                  })}
                >
                  {updateMutation.isPending ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Send size={20} color="#ffffff" />
                  )}
                  <Text style={{ fontSize: 16, fontWeight: "600", color: "#ffffff" }}>
                    {updateMutation.isPending ? t("feedbackHistory.saving") : t("feedbackHistory.saveChanges")}
                  </Text>
                </Pressable>
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── Detail Modal ── */}
      <Modal visible={!!detailItem} transparent animationType="slide" onRequestClose={() => setDetailItem(null)}>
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
            {detailItem && (
              <>
                <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 20 }}>
                  <Text style={{ flex: 1, fontSize: 18, fontWeight: "700", color: colors.heading }} numberOfLines={1}>
                    {detailItem.subject}
                  </Text>
                  <Pressable
                    onPress={() => setDetailItem(null)}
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

                <ScrollView contentContainerStyle={{ paddingBottom: screenSpacing }}>
                  <View style={{ flexDirection: "row", gap: 8, marginBottom: 16 }}>
                    <View
                      style={{
                        borderRadius: 6,
                        paddingVertical: 4,
                        paddingHorizontal: 10,
                        backgroundColor: (CATEGORY_COLORS[detailItem.category] ?? colors.gray[500]) + "15",
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: "600", color: CATEGORY_COLORS[detailItem.category] ?? colors.gray[500] }}>
                        {detailItem.category}
                      </Text>
                    </View>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 4,
                        borderRadius: 6,
                        paddingVertical: 4,
                        paddingHorizontal: 8,
                        backgroundColor: (statusConfig[detailItem.status] ?? statusConfig.new).color + "15",
                      }}
                    >
                      {(statusConfig[detailItem.status] ?? statusConfig.new).icon}
                      <Text style={{ fontSize: 12, fontWeight: "600", color: (statusConfig[detailItem.status] ?? statusConfig.new).color }}>
                        {t((statusConfig[detailItem.status] ?? statusConfig.new).labelKey)}
                      </Text>
                    </View>
                  </View>

                  <View
                    style={{
                      backgroundColor: "#ffffff",
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: colors.gray[200],
                      padding: 16,
                      marginBottom: 20,
                    }}
                  >
                    <Text style={{ fontSize: 15, color: colors.gray[800], lineHeight: 22 }}>
                      {detailItem.message}
                    </Text>
                  </View>

                  {detail && detail.attachments.length > 0 && (
                    <View
                      style={{
                        backgroundColor: "#ffffff",
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: colors.gray[200],
                        padding: 16,
                        marginBottom: 20,
                      }}
                    >
                      <Text style={{ fontSize: 13, fontWeight: "700", color: colors.gray[500], marginBottom: 12, textTransform: "uppercase", letterSpacing: 0.5 }}>
                        Attachments ({detail.attachments.length})
                      </Text>
                      {detail.attachments.map((att) => {
                        if (isImageType(att.content_type)) {
                          return (
                            <View key={att.id} style={{ marginBottom: 12 }}>
                              <Image
                                source={{ uri: att.file_url }}
                                style={{ width: "100%", height: 200, borderRadius: 8 }}
                                resizeMode="cover"
                              />
                              <Text style={{ fontSize: 12, color: colors.gray[500], marginTop: 6 }}>
                                {att.file_name} · {formatFileSize(att.file_size)}
                              </Text>
                            </View>
                          )
                        }
                        if (isVideoType(att.content_type)) {
                          return (
                            <VideoAttachment
                              key={att.id}
                              fileUrl={att.file_url}
                              fileName={att.file_name}
                              fileSize={att.file_size}
                              onDownload={downloadAndOpen}
                            />
                          )
                        }
                        const isPdf = isPdfType(att.content_type, att.file_name)
                        return (
                          <Pressable
                            key={att.id}
                            onPress={() => downloadAndOpen(att.file_url, att.file_name)}
                            style={({ pressed }) => ({
                              flexDirection: "row",
                              alignItems: "center",
                              gap: 12,
                              paddingVertical: 12,
                              paddingHorizontal: 12,
                              borderRadius: 10,
                              backgroundColor: pressed ? colors.gray[50] : "transparent",
                              borderWidth: 1,
                              borderColor: isPdf ? "#FCA5A5" : colors.gray[200],
                              marginBottom: 8,
                            })}
                          >
                            <View
                              style={{
                                width: 44,
                                height: 44,
                                borderRadius: 10,
                                backgroundColor: isPdf ? "#FEE2E2" : "#F3F4F6",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              {isPdf ? (
                                <Text style={{ fontSize: 14, fontWeight: "800", color: "#DC2626" }}>PDF</Text>
                              ) : (
                                <Paperclip size={22} color={colors.gray[400]} />
                              )}
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text style={{ fontSize: 14, fontWeight: "500", color: colors.primary }} numberOfLines={1}>
                                {att.file_name}
                              </Text>
                              <Text style={{ fontSize: 11, color: colors.gray[400] }}>
                                {formatFileSize(att.file_size)}
                              </Text>
                            </View>
                            <Download size={18} color={colors.primary} />
                          </Pressable>
                        )
                      })}
                    </View>
                  )}

                  <Text style={{ fontSize: 12, color: colors.gray[400], marginBottom: 20 }}>
                    {t("feedbackHistory.submittedOn")}: {new Date(detailItem.created_at).toLocaleDateString()}
                  </Text>

                  {detailItem.resolution_notes && (
                    <View
                      style={{
                        backgroundColor: "#FEF3C7",
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: "#FDE68A",
                        padding: 16,
                        marginBottom: 20,
                      }}
                    >
                      <Text style={{ fontSize: 13, fontWeight: "600", color: "#92400E", marginBottom: 4 }}>
                        {t("feedbackHistory.resolutionNotes")}
                      </Text>
                      <Text style={{ fontSize: 13, color: "#92400E", lineHeight: 18 }}>
                        {detailItem.resolution_notes}
                      </Text>
                    </View>
                  )}

                  {/* Conversation thread (replies from the support team / system) */}
                  {detailLoading ? (
                    <View style={{ paddingVertical: 12 }}>
                      <ActivityIndicator size="small" color={colors.primary} />
                    </View>
                  ) : detail && detail.messages.length > 0 ? (
                    <View style={{ marginBottom: 20 }}>
                      <Text style={{ fontSize: 13, fontWeight: "700", color: colors.gray[500], marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 }}>
                        {t("feedbackHistory.conversation")}
                      </Text>
                      <View style={{ gap: 8 }}>
                        {detail.messages.map((m) => {
                          const isSystem = m.type === "system"
                          return (
                            <View
                              key={m.id}
                              style={{
                                backgroundColor: isSystem ? colors.gray[100] : "#ffffff",
                                borderRadius: 12,
                                borderWidth: 1,
                                borderColor: colors.gray[200],
                                padding: 12,
                              }}
                            >
                              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 }}>
                                <Text style={{ fontSize: 12, fontWeight: "700", color: isSystem ? colors.gray[500] : colors.primary }}>
                                  {isSystem ? t("feedbackHistory.system") : m.author?.full_name ?? t("feedbackHistory.supportTeam")}
                                </Text>
                                <Text style={{ fontSize: 10, color: colors.gray[400] }}>
                                  {new Date(m.created_at).toLocaleDateString()}
                                </Text>
                              </View>
                              <Text style={{ fontSize: 13, color: colors.gray[700], lineHeight: 18 }}>
                                {m.body}
                              </Text>
                            </View>
                          )
                        })}
                      </View>
                    </View>
                  ) : null}

                  {/* Status history timeline */}
                  {detail && detail.history.length > 0 && (
                    <View style={{ marginBottom: 20 }}>
                      <Text style={{ fontSize: 13, fontWeight: "700", color: colors.gray[500], marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 }}>
                        {t("feedbackHistory.statusHistory")}
                      </Text>
                      <View style={{ gap: 6 }}>
                        {detail.history.map((h) => {
                          const cfg = statusConfig[h.status] ?? statusConfig.new
                          return (
                            <View key={h.id} style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
                              <View style={{ marginTop: 2 }}>{cfg.icon}</View>
                              <View style={{ flex: 1 }}>
                                <Text style={{ fontSize: 12, fontWeight: "600", color: cfg.color }}>
                                  {t(cfg.labelKey)}
                                </Text>
                                {h.note ? (
                                  <Text style={{ fontSize: 12, color: colors.gray[600], marginTop: 1 }}>{h.note}</Text>
                                ) : null}
                                <Text style={{ fontSize: 10, color: colors.gray[400], marginTop: 1 }}>
                                  {new Date(h.created_at).toLocaleDateString()}
                                </Text>
                              </View>
                            </View>
                          )
                        })}
                      </View>
                    </View>
                  )}

                  {detailItem.status === "new" && (
                    <View style={{ flexDirection: "row", gap: 12 }}>
                      <Pressable
                        onPress={() => {
                          const item = detailItem
                          setDetailItem(null)
                          handleEdit(item)
                        }}
                        style={({ pressed }) => ({
                          flexDirection: "row", alignItems: "center", gap: 8, flex: 1,
                          borderRadius: 12, borderWidth: 1.5, borderColor: colors.primary,
                          paddingVertical: 14, justifyContent: "center",
                          backgroundColor: pressed ? colors.primaryLight : "transparent",
                        })}
                      >
                        <Edit3 size={18} color={colors.primary} />
                        <Text style={{ fontSize: 15, fontWeight: "600", color: colors.primary }}>{t("feedbackHistory.edit")}</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => {
                          setDeletingItem(detailItem)
                          setDetailItem(null)
                        }}
                        style={({ pressed }) => ({
                          flexDirection: "row", alignItems: "center", gap: 8, flex: 1,
                          borderRadius: 12, borderWidth: 1.5, borderColor: colors.danger,
                          paddingVertical: 14, justifyContent: "center",
                          backgroundColor: pressed ? "#FEE2E2" : "transparent",
                        })}
                      >
                        <Trash2 size={18} color={colors.danger} />
                        <Text style={{ fontSize: 15, fontWeight: "600", color: colors.danger }}>{t("feedbackHistory.delete")}</Text>
                      </Pressable>
                    </View>
                  )}
                </ScrollView>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* ── Delete Confirm Dialog ── */}
      <ConfirmDialog
        visible={!!deletingItem}
        title="Delete Feedback"
        message="Are you sure you want to delete this feedback? This action cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        destructive
        onConfirm={() => deleteMutation.mutate()}
        onCancel={() => setDeletingItem(null)}
      />
    </ScreenWrapper>
  )
}
