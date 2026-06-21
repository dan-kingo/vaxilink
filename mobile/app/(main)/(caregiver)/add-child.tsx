import { useState, useCallback } from "react"
import { View, Text, Pressable, TextInput, ScrollView, Platform, TouchableOpacity, Modal, KeyboardAvoidingView } from "react-native"
import { useTranslation } from "react-i18next"
import { router } from "expo-router"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { ArrowLeft, Baby, Heart, Venus, Calendar } from "lucide-react-native"
import { useCreateChild } from "@/hooks/useChildren"
import { useAuthStore } from "@/store/authStore"
import { colors } from "@/constants/theme"
import { uploadChildPhoto } from "@/api/children"
import { PhotoPicker } from "@/components/PhotoPicker"
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker"
import type { MediaFile } from "@/types/media"

const SEX_OPTIONS = [
  { value: "male", label: "Male", icon: Heart },
  { value: "female", label: "Female", icon: Venus },
] as const

const MIN_DATE = new Date(2026, 5, 1)

function formatDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function displayDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${day}/${month}/${year}`
}

export default function AddChildScreen() {
  const { t } = useTranslation()
  const insets = useSafeAreaInsets()
  const profile = useAuthStore((s) => s.profile)
  const createChild = useCreateChild()

  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [sex, setSex] = useState<string | null>(null)
  const [dateOfBirth, setDateOfBirth] = useState<Date | null>(null)
  const [showDatePicker, setShowDatePicker] = useState(false)
  const [photoFile, setPhotoFile] = useState<MediaFile | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})

  function validate() {
    const newErrors: Record<string, string> = {}
    if (!firstName.trim()) newErrors.firstName = "First name is required"
    if (!sex) newErrors.sex = "Please select a gender"
    if (!dateOfBirth) newErrors.dob = "Date of birth is required"
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  async function handleSubmit() {
    if (!validate()) return
    if (!profile || !dateOfBirth) return

    const dateStr = formatDate(dateOfBirth)

    const child = await createChild.mutateAsync({
      first_name: firstName.trim(),
      last_name: lastName.trim() || null,
      sex: sex as "male" | "female",
      date_of_birth: dateStr,
      region_id: profile.region_id,
      zone_id: profile.zone_id,
      woreda_id: profile.woreda_id,
      kebele_id: profile.kebele_id,
      caregiver_profile_id: profile.id,
    })

    // Photo upload needs a real server id; skip when the child was queued
    // offline (local_-prefixed id) — the record syncs first, photo can follow.
    if (photoFile && !child.id.startsWith("local_")) {
      try {
        await uploadChildPhoto(child.id, photoFile.uri, photoFile.mimeType)
      } catch {
        // photo upload failure shouldn't block registration
      }
    }
    router.back()
  }

  const isSubmitting = createChild.isPending

  const handleDateChange = useCallback(
    (_event: DateTimePickerEvent, selectedDate?: Date) => {
      if (Platform.OS === "android") setShowDatePicker(false)
      if (selectedDate && selectedDate >= MIN_DATE) {
        setDateOfBirth(selectedDate)
      }
    },
    [],
  )

  return (
    <View style={{ flex: 1, backgroundColor: "#F7FAFD" }}>
      <View
        style={{
          paddingTop: insets.top + 12,
          paddingBottom: 12,
          paddingHorizontal: 20,
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: "#ffffff",
          borderBottomWidth: 1,
          borderBottomColor: "#F1F5F9",
        }}
      >
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => ({
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor: pressed ? colors.gray[100] : "transparent",
            alignItems: "center",
            justifyContent: "center",
          })}
        >
          <ArrowLeft size={24} color={colors.heading} />
        </Pressable>
        <Text style={{ flex: 1, fontSize: 18, fontWeight: "700", color: colors.heading, marginLeft: 8 }}>
          {t("children.registerChild")}
        </Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 20, paddingBottom: 0 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          <View style={{ marginBottom: 20 }}>
            <PhotoPicker value={photoFile} onChange={setPhotoFile} />
          </View>

          <View
            style={{
              backgroundColor: "#ffffff",
              borderRadius: 20,
              borderWidth: 1,
              borderColor: colors.gray[200],
              padding: 20,
              marginBottom: 16,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 20 }}>
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  backgroundColor: colors.primaryLight,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Baby size={22} color={colors.primary} />
              </View>
              <View>
                <Text style={{ fontSize: 16, fontWeight: "700", color: colors.heading }}>
                  {t("children.childInfo")}
                </Text>
                <Text style={{ fontSize: 12, color: colors.gray[500] }}>
                  {t("children.childInfoDesc")}
                </Text>
              </View>
            </View>

            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 13, fontWeight: "600", color: colors.gray[700], marginBottom: 6 }}>
                {t("children.firstName")} <Text style={{ color: colors.danger }}>*</Text>
              </Text>
              <TextInput
                style={{
                  borderWidth: 1,
                  borderColor: errors.firstName ? colors.danger : colors.gray[300],
                  borderRadius: 12,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  fontSize: 16,
                  color: colors.heading,
                  backgroundColor: "#ffffff",
                }}
                placeholder={t("children.firstNamePlaceholder")}
                placeholderTextColor={colors.placeholder}
                value={firstName}
                onChangeText={setFirstName}
                autoCapitalize="words"
              />
              {errors.firstName && (
                <Text style={{ color: colors.danger, fontSize: 12, marginTop: 4 }}>{errors.firstName}</Text>
              )}
            </View>

            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 13, fontWeight: "600", color: colors.gray[700], marginBottom: 6 }}>
                {t("children.lastName")}
              </Text>
              <TextInput
                style={{
                  borderWidth: 1,
                  borderColor: colors.gray[300],
                  borderRadius: 12,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  fontSize: 16,
                  color: colors.heading,
                  backgroundColor: "#ffffff",
                }}
                placeholder={t("children.lastNamePlaceholder")}
                placeholderTextColor={colors.placeholder}
                value={lastName}
                onChangeText={setLastName}
                autoCapitalize="words"
              />
            </View>

            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 13, fontWeight: "600", color: colors.gray[700], marginBottom: 6 }}>
                {t("children.sex")} <Text style={{ color: colors.danger }}>*</Text>
              </Text>
              <View style={{ flexDirection: "row", gap: 10 }}>
                {SEX_OPTIONS.map((option) => {
                  const isSelected = sex === option.value
                  const Icon = option.icon
                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => setSex(option.value)}
                      style={({ pressed }) => ({
                        flex: 1,
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                        paddingVertical: 12,
                        borderRadius: 12,
                        borderWidth: 1.5,
                        borderColor: isSelected ? colors.primary : colors.gray[200],
                        backgroundColor: isSelected ? colors.primaryLight : "#ffffff",
                        opacity: pressed ? 0.8 : 1,
                      })}
                    >
                      <Icon
                        size={18}
                        color={isSelected ? colors.primary : colors.gray[400]}
                      />
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: "600",
                          color: isSelected ? colors.primary : colors.gray[600],
                        }}
                      >
                        {option.label}
                      </Text>
                    </Pressable>
                  )
                })}
              </View>
              {errors.sex && (
                <Text style={{ color: colors.danger, fontSize: 12, marginTop: 4 }}>{errors.sex}</Text>
              )}
            </View>

            <View style={{ marginBottom: 8 }}>
              <Text style={{ fontSize: 13, fontWeight: "600", color: colors.gray[700], marginBottom: 6 }}>
                {t("children.dateOfBirth")} <Text style={{ color: colors.danger }}>*</Text>
              </Text>
              <TouchableOpacity
                onPress={() => setShowDatePicker(true)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  borderWidth: 1,
                  borderColor: errors.dob ? colors.danger : colors.gray[300],
                  borderRadius: 12,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  backgroundColor: "#ffffff",
                }}
              >
                <Calendar size={18} color={colors.gray[400]} style={{ marginRight: 10 }} />
                <Text
                  style={{
                    flex: 1,
                    fontSize: 16,
                    color: dateOfBirth ? colors.heading : colors.placeholder,
                  }}
                >
                  {dateOfBirth ? displayDate(dateOfBirth) : "Select date of birth"}
                </Text>
              </TouchableOpacity>
              {errors.dob && (
                <Text style={{ color: colors.danger, fontSize: 12, marginTop: 4 }}>{errors.dob}</Text>
              )}

              {showDatePicker && (
                Platform.OS === "ios" ? (
                  <Modal transparent animationType="slide">
                    <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.4)" }}>
                      <View style={{ backgroundColor: "#ffffff", borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: 40 }}>
                        <View style={{ flexDirection: "row", justifyContent: "flex-end", paddingHorizontal: 16, paddingTop: 12 }}>
                          <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                            <Text style={{ fontSize: 16, fontWeight: "600", color: colors.primary }}>{t("children.done")}</Text>
                          </TouchableOpacity>
                        </View>
                        <DateTimePicker
                          value={dateOfBirth || MIN_DATE}
                          mode="date"
                          display="spinner"
                          minimumDate={MIN_DATE}
                          onChange={handleDateChange}
                        />
                      </View>
                    </View>
                  </Modal>
                ) : (
                  <DateTimePicker
                    value={dateOfBirth || MIN_DATE}
                    mode="date"
                    display="default"
                    minimumDate={MIN_DATE}
                    onChange={handleDateChange}
                  />
                )
              )}
            </View>
          </View>

          <View
            style={{
              backgroundColor: colors.primaryLight,
              borderRadius: 12,
              padding: 14,
              marginBottom: 16,
            }}
          >
            <Text style={{ fontSize: 13, color: colors.gray[600], lineHeight: 18 }}>
              {t("children.locationAutoFill")}
            </Text>
          </View>
        </ScrollView>

        <View
          style={{
            paddingHorizontal: 20,
            paddingBottom: insets.bottom + 16,
            paddingTop: 12,
            backgroundColor: "#F7FAFD",
          }}
        >
          <Pressable
            onPress={handleSubmit}
            disabled={isSubmitting}
            style={({ pressed }) => ({
              backgroundColor: isSubmitting ? colors.primaryDark : pressed ? colors.primaryDark : colors.primary,
              paddingVertical: 16,
              borderRadius: 16,
              alignItems: "center",
              justifyContent: "center",
              shadowColor: colors.primary,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.2,
              shadowRadius: 8,
              elevation: 4,
              opacity: isSubmitting ? 0.8 : 1,
            })}
          >
            <Text style={{ fontSize: 16, fontWeight: "700", color: "#ffffff" }}>
              {isSubmitting ? t("children.registering") : t("children.registerChild")}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  )
}
