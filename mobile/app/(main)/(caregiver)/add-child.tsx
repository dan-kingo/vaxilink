import { useState } from "react"
import { View, Text, Pressable, TextInput, ScrollView, KeyboardAvoidingView, Platform } from "react-native"
import { useTranslation } from "react-i18next"
import { router } from "expo-router"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { ArrowLeft, Baby, Calendar, Heart, Venus, Sparkles, ChevronDown } from "lucide-react-native"
import { useCreateChild } from "@/hooks/useChildren"
import { useAuthStore } from "@/store/authStore"
import { colors } from "@/constants/theme"

const SEX_OPTIONS = [
  { value: "male", label: "Male", icon: Heart },
  { value: "female", label: "Female", icon: Venus },
  { value: "other", label: "Other", icon: Sparkles },
] as const

export default function AddChildScreen() {
  const { t } = useTranslation()
  const insets = useSafeAreaInsets()
  const profile = useAuthStore((s) => s.profile)
  const createChild = useCreateChild()

  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [sex, setSex] = useState<string | null>(null)
  const [dobYear, setDobYear] = useState("")
  const [dobMonth, setDobMonth] = useState("")
  const [dobDay, setDobDay] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})

  function validate() {
    const newErrors: Record<string, string> = {}

    if (!firstName.trim()) newErrors.firstName = "First name is required"
    if (!sex) newErrors.sex = "Please select a gender"
    if (!dobYear || !dobMonth || !dobDay) {
      newErrors.dob = "Complete date of birth is required"
    } else {
      const year = parseInt(dobYear, 10)
      const month = parseInt(dobMonth, 10)
      const day = parseInt(dobDay, 10)
      if (year < 1900 || year > new Date().getFullYear()) newErrors.dob = "Invalid year"
      if (month < 1 || month > 12) newErrors.dob = "Invalid month"
      if (day < 1 || day > 31) newErrors.dob = "Invalid day"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  async function handleSubmit() {
    if (!validate()) return
    if (!profile) return

    const month = dobMonth.padStart(2, "0")
    const day = dobDay.padStart(2, "0")
    const dateOfBirth = `${dobYear}-${month}-${day}`

    const response = await createChild.mutateAsync({
      first_name: firstName.trim(),
      last_name: lastName.trim() || null,
      sex: sex as "male" | "female" | "other",
      date_of_birth: dateOfBirth,
      region_id: profile.region_id,
      zone_id: profile.zone_id,
      woreda_id: profile.woreda_id,
      kebele_id: profile.kebele_id,
      caregiver_profile_id: profile.id,
    })

    if (response.data.success) {
      router.back()
    }
  }

  const isSubmitting = createChild.isPending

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
          contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View
            style={{
              backgroundColor: "#ffffff",
              borderRadius: 20,
              borderWidth: 1,
              borderColor: colors.gray[200],
              padding: 20,
              marginBottom: 20,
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
                placeholder="e.g. Samuel"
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
                placeholder="e.g. Bekele"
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
              <View style={{ flexDirection: "row", gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <TextInput
                    style={{
                      borderWidth: 1,
                      borderColor: errors.dob ? colors.danger : colors.gray[300],
                      borderRadius: 12,
                      paddingHorizontal: 14,
                      paddingVertical: 12,
                      fontSize: 16,
                      color: colors.heading,
                      backgroundColor: "#ffffff",
                      textAlign: "center",
                    }}
                    placeholder="YYYY"
                    placeholderTextColor={colors.placeholder}
                    value={dobYear}
                    onChangeText={(v) => setDobYear(v.replace(/[^0-9]/g, "").slice(0, 4))}
                    keyboardType="number-pad"
                    maxLength={4}
                  />
                  <Text style={{ fontSize: 11, color: colors.gray[400], textAlign: "center", marginTop: 4 }}>
                    Year
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <TextInput
                    style={{
                      borderWidth: 1,
                      borderColor: errors.dob ? colors.danger : colors.gray[300],
                      borderRadius: 12,
                      paddingHorizontal: 14,
                      paddingVertical: 12,
                      fontSize: 16,
                      color: colors.heading,
                      backgroundColor: "#ffffff",
                      textAlign: "center",
                    }}
                    placeholder="MM"
                    placeholderTextColor={colors.placeholder}
                    value={dobMonth}
                    onChangeText={(v) => setDobMonth(v.replace(/[^0-9]/g, "").slice(0, 2))}
                    keyboardType="number-pad"
                    maxLength={2}
                  />
                  <Text style={{ fontSize: 11, color: colors.gray[400], textAlign: "center", marginTop: 4 }}>
                    Month
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <TextInput
                    style={{
                      borderWidth: 1,
                      borderColor: errors.dob ? colors.danger : colors.gray[300],
                      borderRadius: 12,
                      paddingHorizontal: 14,
                      paddingVertical: 12,
                      fontSize: 16,
                      color: colors.heading,
                      backgroundColor: "#ffffff",
                      textAlign: "center",
                    }}
                    placeholder="DD"
                    placeholderTextColor={colors.placeholder}
                    value={dobDay}
                    onChangeText={(v) => setDobDay(v.replace(/[^0-9]/g, "").slice(0, 2))}
                    keyboardType="number-pad"
                    maxLength={2}
                  />
                  <Text style={{ fontSize: 11, color: colors.gray[400], textAlign: "center", marginTop: 4 }}>
                    Day
                  </Text>
                </View>
              </View>
              {errors.dob && (
                <Text style={{ color: colors.danger, fontSize: 12, marginTop: 4 }}>{errors.dob}</Text>
              )}
            </View>
          </View>

          <View
            style={{
              backgroundColor: colors.primaryLight,
              borderRadius: 12,
              padding: 14,
              marginBottom: 24,
            }}
          >
            <Text style={{ fontSize: 13, color: colors.gray[600], lineHeight: 18 }}>
              {t("children.locationAutoFill")}
            </Text>
          </View>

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
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  )
}
