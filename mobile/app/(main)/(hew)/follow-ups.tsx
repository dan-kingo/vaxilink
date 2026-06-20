import { useState } from "react"
import {
  View,
  Text,
  Pressable,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Platform,
} from "react-native"
import { useTranslation } from "react-i18next"
import { router, useLocalSearchParams } from "expo-router"
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker"
import { ArrowLeft, Plus, CalendarClock, Check } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { Shimmer } from "@/components/Shimmer"
import { useFollowUps, useCreateFollowUp } from "@/hooks/useFollowUps"
import { useToast } from "@/components/ToastProvider"
import type { FollowUpStatus } from "@/api/followUps"
import { colors } from "@/constants/theme"

const STATUS_COLORS: Record<FollowUpStatus, string> = {
  planned: colors.primary,
  completed: colors.success,
  missed: colors.danger,
  cancelled: colors.gray[500],
}

function fmt(d: Date): string {
  return d.toISOString().slice(0, 10)
}

export default function FollowUpsScreen() {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const { childId } = useLocalSearchParams<{ childId: string }>()
  const create = useCreateFollowUp()

  const [showForm, setShowForm] = useState(false)
  const [date, setDate] = useState(new Date())
  const [showDate, setShowDate] = useState(false)
  const [notes, setNotes] = useState("")

  const { data, isLoading, refetch, isFetching } = useFollowUps({ child_id: childId, limit: 50 })
  const followUps = data?.data ?? []

  const onSubmit = async () => {
    if (!childId) return
    try {
      await create.mutateAsync({
        child_id: childId,
        scheduled_for: fmt(date),
        notes: notes.trim() || null,
      })
      setShowForm(false)
      setNotes("")
      showToast({ title: t("hewFollowUps.saved"), type: "success" })
    } catch {
      showToast({ title: t("hewFollowUps.failed"), type: "error" })
    }
  }

  const onDateChange = (_e: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === "android") setShowDate(false)
    if (selected) setDate(selected)
  }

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
          {t("hewFollowUps.title")}
        </Text>
        <Pressable onPress={() => setShowForm((v) => !v)}>
          <Plus size={24} color={colors.primary} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: 60 }}>
        {showForm && (
          <View
            style={{
              backgroundColor: "#ffffff",
              borderRadius: 14,
              borderWidth: 1,
              borderColor: colors.gray[200],
              padding: 16,
              marginBottom: 20,
            }}
          >
            <Text style={label}>{t("hewFollowUps.date")}</Text>
            <Pressable onPress={() => setShowDate(true)} style={field}>
              <Text style={{ flex: 1, fontSize: 15, color: colors.gray[800] }}>{date.toLocaleDateString()}</Text>
            </Pressable>
            {showDate && (
              <DateTimePicker
                value={date}
                mode="date"
                onChange={onDateChange}
                display={Platform.OS === "ios" ? "spinner" : "default"}
              />
            )}
            <Text style={label}>{t("hewFollowUps.notes")}</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder={t("hewFollowUps.notesPlaceholder")}
              placeholderTextColor={colors.gray[400]}
              multiline
              style={[input, { minHeight: 70, textAlignVertical: "top" }]}
            />
            <Pressable
              onPress={onSubmit}
              disabled={create.isPending}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                borderRadius: 12,
                paddingVertical: 14,
                backgroundColor: create.isPending ? colors.gray[300] : pressed ? colors.primaryDark : colors.primary,
              })}
            >
              {create.isPending ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Check size={18} color="#ffffff" />
              )}
              <Text style={{ fontSize: 15, fontWeight: "600", color: "#ffffff" }}>{t("hewFollowUps.add")}</Text>
            </Pressable>
          </View>
        )}

        {isLoading ? (
          <>
            {Array.from({ length: 3 }).map((_, i) => (
              <Shimmer key={i} width="100%" height={64} borderRadius={14} style={{ marginBottom: 10 }} />
            ))}
          </>
        ) : followUps.length === 0 ? (
          <View style={{ alignItems: "center", paddingVertical: 40 }}>
            <CalendarClock size={48} color={colors.gray[300]} />
            <Text style={{ fontSize: 15, color: colors.gray[500], marginTop: 12 }}>
              {t("hewFollowUps.empty")}
            </Text>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {followUps.map((f) => (
              <View
                key={f.id}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: "#ffffff",
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: colors.gray[200],
                  padding: 14,
                }}
              >
                <CalendarClock size={20} color={STATUS_COLORS[f.status]} style={{ marginRight: 12 }} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: "600", color: colors.gray[800] }}>
                    {new Date(f.scheduled_for).toLocaleDateString()}
                  </Text>
                  {f.notes ? (
                    <Text style={{ fontSize: 12, color: colors.gray[500] }} numberOfLines={2}>
                      {f.notes}
                    </Text>
                  ) : null}
                </View>
                <Text style={{ fontSize: 11, fontWeight: "600", color: STATUS_COLORS[f.status], textTransform: "capitalize" }}>
                  {f.status}
                </Text>
              </View>
            ))}
          </View>
        )}

        {isFetching && !isLoading && (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 16 }} />
        )}
        <Pressable onPress={() => refetch()} style={{ paddingVertical: 16, alignItems: "center" }}>
          <Text style={{ fontSize: 13, color: colors.primary, fontWeight: "600" }}>{t("hewFollowUps.refresh")}</Text>
        </Pressable>
      </ScrollView>
    </ScreenWrapper>
  )
}

const label = {
  fontSize: 13,
  fontWeight: "600" as const,
  color: colors.gray[500],
  marginBottom: 8,
  textTransform: "uppercase" as const,
  letterSpacing: 0.5,
}

const field = {
  flexDirection: "row" as const,
  alignItems: "center" as const,
  backgroundColor: "#ffffff",
  borderRadius: 12,
  borderWidth: 1,
  borderColor: colors.gray[200],
  paddingHorizontal: 16,
  paddingVertical: 14,
  marginBottom: 16,
}

const input = {
  backgroundColor: "#ffffff",
  borderRadius: 12,
  borderWidth: 1,
  borderColor: colors.gray[200],
  paddingHorizontal: 16,
  paddingVertical: 14,
  fontSize: 15,
  color: colors.gray[800],
  marginBottom: 16,
}
