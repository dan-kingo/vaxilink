import { useState } from "react"
import {
  View,
  Text,
  Pressable,
  ScrollView,
  TextInput,
  Modal,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
} from "react-native"
import { useTranslation } from "react-i18next"
import { router, useLocalSearchParams } from "expo-router"
import { useQuery } from "@tanstack/react-query"
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker"
import { ArrowLeft, ChevronDown, Minus, Plus, Check, Syringe } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { getVaccines, type Vaccine } from "@/api/schedules"
import { useRecordVaccine } from "@/hooks/useVaccineRecords"
import { useToast } from "@/components/ToastProvider"
import { colors } from "@/constants/theme"

function fmt(d: Date): string {
  return d.toISOString().slice(0, 10)
}

export default function RecordVaccineScreen() {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const { childId } = useLocalSearchParams<{ childId: string }>()
  const record = useRecordVaccine(childId!)

  const [vaccine, setVaccine] = useState<Vaccine | null>(null)
  const [dose, setDose] = useState(1)
  const [date, setDate] = useState(new Date())
  const [showDate, setShowDate] = useState(false)
  const [batch, setBatch] = useState("")
  const [notes, setNotes] = useState("")
  const [showPicker, setShowPicker] = useState(false)

  const { data: vaccines, isLoading } = useQuery({
    queryKey: ["vaccines"],
    queryFn: async () => {
      const res = await getVaccines()
      if (res.data.success) return res.data.data
      throw new Error(res.data.error)
    },
  })

  const canSubmit = !!vaccine && dose >= 1 && !record.isPending

  const onSubmit = async () => {
    if (!vaccine) return
    try {
      await record.mutateAsync({
        vaccine_id: vaccine.id,
        dose_number: dose,
        administered_on: fmt(date),
        batch_number: batch.trim() || null,
        notes: notes.trim() || null,
      })
      showToast({ title: t("hewRecordVaccine.saved"), type: "success" })
      router.back()
    } catch {
      showToast({ title: t("hewRecordVaccine.failed"), type: "error" })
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
          {t("hewRecordVaccine.title")}
        </Text>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
      >
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: 60 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Vaccine */}
        <Text style={label}>{t("hewRecordVaccine.vaccine")}</Text>
        <Pressable onPress={() => setShowPicker(true)} style={field}>
          <Text style={{ flex: 1, fontSize: 15, color: vaccine ? colors.gray[800] : colors.gray[400] }}>
            {vaccine ? vaccine.name : t("hewRecordVaccine.selectVaccine")}
          </Text>
          <ChevronDown size={18} color={colors.gray[400]} />
        </Pressable>

        {/* Dose */}
        <Text style={label}>{t("hewRecordVaccine.dose")}</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 20 }}>
          <Pressable onPress={() => setDose((d) => Math.max(1, d - 1))} style={stepperBtn}>
            <Minus size={18} color={colors.gray[700]} />
          </Pressable>
          <Text style={{ fontSize: 18, fontWeight: "700", color: colors.gray[800], minWidth: 24, textAlign: "center" }}>
            {dose}
          </Text>
          <Pressable onPress={() => setDose((d) => d + 1)} style={stepperBtn}>
            <Plus size={18} color={colors.gray[700]} />
          </Pressable>
        </View>

        {/* Date */}
        <Text style={label}>{t("hewRecordVaccine.date")}</Text>
        <Pressable onPress={() => setShowDate(true)} style={field}>
          <Text style={{ flex: 1, fontSize: 15, color: colors.gray[800] }}>{date.toLocaleDateString()}</Text>
        </Pressable>
        {showDate && (
          <DateTimePicker
            value={date}
            mode="date"
            maximumDate={new Date()}
            onChange={onDateChange}
            display={Platform.OS === "ios" ? "spinner" : "default"}
          />
        )}

        {/* Batch */}
        <Text style={label}>{t("hewRecordVaccine.batch")}</Text>
        <TextInput
          value={batch}
          onChangeText={setBatch}
          placeholder={t("hewRecordVaccine.batchPlaceholder")}
          placeholderTextColor={colors.gray[400]}
          style={input}
        />

        {/* Notes */}
        <Text style={label}>{t("hewRecordVaccine.notes")}</Text>
        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder={t("hewRecordVaccine.notesPlaceholder")}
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
          {record.isPending ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Check size={20} color="#ffffff" />
          )}
          <Text style={{ fontSize: 16, fontWeight: "600", color: "#ffffff" }}>
            {t("hewRecordVaccine.save")}
          </Text>
        </Pressable>
      </ScrollView>
      </KeyboardAvoidingView>

      {/* Vaccine picker */}
      <Modal visible={showPicker} transparent animationType="fade" onRequestClose={() => setShowPicker(false)}>
        <Pressable
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "center", paddingHorizontal: 24 }}
          onPress={() => setShowPicker(false)}
        >
          <Pressable
            style={{ backgroundColor: "#ffffff", borderRadius: 16, maxHeight: "70%", overflow: "hidden" }}
            onPress={() => {}}
          >
            <Text style={{ fontSize: 16, fontWeight: "700", color: colors.heading, padding: 16 }}>
              {t("hewRecordVaccine.selectVaccine")}
            </Text>
            {isLoading ? (
              <ActivityIndicator color={colors.primary} style={{ paddingVertical: 24 }} />
            ) : (
              <ScrollView>
                {(vaccines ?? []).map((v) => (
                  <Pressable
                    key={v.id}
                    onPress={() => {
                      setVaccine(v)
                      setShowPicker(false)
                    }}
                    style={({ pressed }) => ({
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 10,
                      paddingVertical: 14,
                      paddingHorizontal: 16,
                      backgroundColor: pressed ? colors.gray[50] : "#ffffff",
                    })}
                  >
                    <Syringe size={18} color={colors.primary} />
                    <Text style={{ fontSize: 15, color: colors.gray[800] }}>{v.name}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}
          </Pressable>
        </Pressable>
      </Modal>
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

const stepperBtn = {
  width: 44,
  height: 44,
  borderRadius: 12,
  borderWidth: 1,
  borderColor: colors.gray[200],
  backgroundColor: "#ffffff",
  alignItems: "center" as const,
  justifyContent: "center" as const,
}
