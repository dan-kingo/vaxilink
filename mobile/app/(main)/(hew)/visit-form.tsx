import { useState } from "react"
import { View, Text, Pressable, ScrollView, TextInput, ActivityIndicator, Platform } from "react-native"
import { useTranslation } from "react-i18next"
import { router, useLocalSearchParams } from "expo-router"
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker"
import { ArrowLeft, Check } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { useCreateHomeVisit } from "@/hooks/useHomeVisits"
import { useToast } from "@/components/ToastProvider"
import { colors } from "@/constants/theme"

function fmt(d: Date): string {
  return d.toISOString().slice(0, 10)
}

export default function VisitFormScreen() {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const { childId } = useLocalSearchParams<{ childId?: string }>()
  const create = useCreateHomeVisit()

  const [purpose, setPurpose] = useState("")
  const [date, setDate] = useState(new Date())
  const [showDate, setShowDate] = useState(false)
  const [notes, setNotes] = useState("")

  const canSubmit = purpose.trim().length > 0 && !create.isPending

  const onSubmit = async () => {
    try {
      await create.mutateAsync({
        child_id: childId ?? null,
        scheduled_for: fmt(date),
        visit_purpose: purpose.trim(),
        notes: notes.trim() || null,
      })
      showToast({ title: t("hewVisitForm.saved"), type: "success" })
      router.back()
    } catch {
      showToast({ title: t("hewVisitForm.failed"), type: "error" })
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
          {t("hewVisitForm.title")}
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: 60 }}>
        <Text style={label}>{t("hewVisitForm.purpose")}</Text>
        <TextInput
          value={purpose}
          onChangeText={setPurpose}
          placeholder={t("hewVisitForm.purposePlaceholder")}
          placeholderTextColor={colors.gray[400]}
          style={input}
        />

        <Text style={label}>{t("hewVisitForm.date")}</Text>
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

        <Text style={label}>{t("hewVisitForm.notes")}</Text>
        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder={t("hewVisitForm.notesPlaceholder")}
          placeholderTextColor={colors.gray[400]}
          multiline
          style={[input, { minHeight: 90, textAlignVertical: "top" }]}
        />

        <Pressable
          onPress={onSubmit}
          disabled={!canSubmit}
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            borderRadius: 12,
            paddingVertical: 16,
            marginTop: 24,
            backgroundColor: !canSubmit ? colors.gray[300] : pressed ? colors.primaryDark : colors.primary,
          })}
        >
          {create.isPending ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Check size={20} color="#ffffff" />
          )}
          <Text style={{ fontSize: 16, fontWeight: "600", color: "#ffffff" }}>{t("hewVisitForm.save")}</Text>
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
  marginBottom: 20,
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
  marginBottom: 20,
}
