import { useState } from "react"
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native"
import { router } from "expo-router"
import { useTranslation } from "react-i18next"
import { ArrowRight, ChevronLeft, Phone, User, Globe } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { useBottomSpacing } from "@/hooks/useBottomSpacing"
import { updateMyCaregiverProfile } from "@/api/profiles"
import { useToast } from "@/components/ToastProvider"
import { colors } from "@/constants/theme"

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "am", label: "Amharic" },
  { value: "om", label: "Afan Oromo" },
  { value: "ti", label: "Tigrigna" },
  { value: "so", label: "Somali" },
]

export default function EmergencyContactScreen() {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const { bottomInset } = useBottomSpacing()
  const [contactName, setContactName] = useState("")
  const [contactPhone, setContactPhone] = useState("")
  const [preferredLang, setPreferredLang] = useState("")
  const [loading, setLoading] = useState(false)

  async function handleSubmit() {
    if (!contactName.trim()) {
      showToast({ title: t("caregiverOnboarding.enterContactName"), type: "info" })
      return
    }
    if (!contactPhone.trim()) {
      showToast({ title: t("caregiverOnboarding.enterContactPhone"), type: "info" })
      return
    }
    if (!preferredLang) {
      showToast({ title: t("caregiverOnboarding.selectLanguage"), type: "info" })
      return
    }

    setLoading(true)
    try {
      await updateMyCaregiverProfile({
        emergency_contact_name: contactName.trim(),
        emergency_contact_phone: contactPhone.trim(),
        preferred_language: preferredLang,
      })
      router.push("/(main)/(caregiver)/onboarding/photo")
    } catch {
      showToast({ title: t("caregiverOnboarding.saveFailed"), type: "error" })
    } finally {
      setLoading(false)
    }
  }

  return (
    <ScreenWrapper withSafeArea={false}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <View className="flex-1">
          <View className="flex-row items-center px-4 pt-14 pb-3">
            <Pressable onPress={() => router.back()} className="mr-3 p-1" hitSlop={8}>
              <ChevronLeft size={24} color={colors.heading} />
            </Pressable>
            <View className="flex-1">
              <Text className="text-lg font-bold text-heading">{t("caregiverOnboarding.emergencyContactTitle")}</Text>
              <Text className="text-sm text-gray-500">{t("caregiverOnboarding.step2of3")}</Text>
            </View>
          </View>

          <ScrollView
            className="flex-1 px-4"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 32 }}
          >
            <View className="mt-3 gap-5">
              {/* Contact name */}
              <View>
                <View className="mb-1.5 flex-row items-center gap-1.5">
                  <User size={15} color={colors.gray[600]} />
                  <Text className="text-sm font-medium text-gray-700">{t("caregiverOnboarding.contactName")}</Text>
                </View>
                <View className="h-13 justify-center rounded-xl border border-gray-300 bg-white px-3.5">
                  <TextInput
                    value={contactName}
                    onChangeText={setContactName}
                    placeholder={t("caregiverOnboarding.contactNamePlaceholder")}
                    placeholderTextColor={colors.placeholder}
                    className="text-base text-heading"
                    returnKeyType="next"
                  />
                </View>
              </View>

              {/* Contact phone */}
              <View>
                <View className="mb-1.5 flex-row items-center gap-1.5">
                  <Phone size={15} color={colors.gray[600]} />
                  <Text className="text-sm font-medium text-gray-700">{t("caregiverOnboarding.contactPhone")}</Text>
                </View>
                <View className="h-13 justify-center rounded-xl border border-gray-300 bg-white px-3.5">
                  <TextInput
                    value={contactPhone}
                    onChangeText={setContactPhone}
                    placeholder={t("caregiverOnboarding.contactPhonePlaceholder")}
                    placeholderTextColor={colors.placeholder}
                    className="text-base text-heading"
                    keyboardType="phone-pad"
                    returnKeyType="done"
                  />
                </View>
              </View>

              {/* Preferred language */}
              <View>
                <View className="mb-1.5 flex-row items-center gap-1.5">
                  <Globe size={15} color={colors.gray[600]} />
                  <Text className="text-sm font-medium text-gray-700">{t("caregiverOnboarding.preferredLanguage")}</Text>
                </View>
                <View className="flex-row flex-wrap gap-2.5">
                  {LANGUAGES.map((lang) => (
                    <Pressable
                      key={lang.value}
                      onPress={() => setPreferredLang(lang.value)}
                      className={`rounded-xl border-2 px-4 py-3 ${
                        preferredLang === lang.value
                          ? "border-primary bg-primary-light"
                          : "border-gray-200 bg-white"
                      }`}
                    >
                      <Text
                        className={`text-sm font-medium ${
                          preferredLang === lang.value ? "text-primary" : "text-gray-600"
                        }`}
                      >
                        {lang.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>
          </ScrollView>

          {/* Submit */}
          <View className="px-4" style={{ paddingBottom: bottomInset + 16 }}>
            <Pressable
              onPress={handleSubmit}
              disabled={loading}
              className={`h-14 flex-row items-center justify-center rounded-full bg-primary gap-2 ${
                loading ? "opacity-60" : ""
              }`}
            >
              {loading ? (
                <ActivityIndicator color={colors.white} size="small" />
              ) : (
                <>
                  <Text className="text-base font-semibold text-white">{t("caregiverOnboarding.next")}</Text>
                  <ArrowRight size={20} color={colors.white} />
                </>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  )
}
