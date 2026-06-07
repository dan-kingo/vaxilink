import { View, Text, Pressable, ScrollView } from "react-native"
import { useTranslation } from "react-i18next"
import { router } from "expo-router"
import { ArrowLeft, Check } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { useLanguage, type SupportedLanguage } from "@/locales"
import { colors } from "@/constants/theme"

const LANGUAGES: { key: SupportedLanguage; label: string; flag: string; nativeLabel: string }[] = [
  { key: "en", label: "English", nativeLabel: "English", flag: "🇬🇧" },
  { key: "am", label: "Amharic", nativeLabel: "አማርኛ", flag: "🇪🇹" },
]

export default function LanguageSettingsScreen() {
  const { t } = useTranslation()
  const { language, setLanguage } = useLanguage()

  const handleSelect = async (key: SupportedLanguage) => {
    await setLanguage(key)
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
          Language Settings
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 40 }}
      >
        <Text
          style={{
            fontSize: 13,
            color: colors.gray[500],
            marginBottom: 16,
            lineHeight: 18,
          }}
        >
          Choose your preferred language for the app interface
        </Text>

        <View
          style={{
            backgroundColor: "#ffffff",
            borderRadius: 14,
            borderWidth: 1,
            borderColor: colors.gray[200],
            overflow: "hidden",
          }}
        >
          {LANGUAGES.map((lang, idx) => {
            const isSelected = language === lang.key
            return (
              <Pressable
                key={lang.key}
                onPress={() => handleSelect(lang.key)}
                style={({ pressed }) => ({
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: 16,
                  paddingHorizontal: 16,
                  backgroundColor: pressed
                    ? colors.gray[50]
                    : isSelected
                      ? colors.primaryLight
                      : "transparent",
                  borderBottomWidth: idx < LANGUAGES.length - 1 ? 1 : 0,
                  borderBottomColor: colors.gray[100],
                })}
              >
                <Text style={{ fontSize: 28, marginRight: 14 }}>{lang.flag}</Text>

                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: "600",
                      color: colors.heading,
                    }}
                  >
                    {lang.label}
                  </Text>
                  <Text
                    style={{
                      fontSize: 13,
                      color: colors.gray[400],
                      marginTop: 1,
                    }}
                  >
                    {lang.nativeLabel}
                  </Text>
                </View>

                {isSelected && (
                  <View
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 12,
                      backgroundColor: colors.primary,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Check size={14} color="#ffffff" strokeWidth={3} />
                  </View>
                )}
              </Pressable>
            )
          })}
        </View>

        <Text
          style={{
            fontSize: 12,
            color: colors.gray[400],
            textAlign: "center",
            marginTop: 20,
            lineHeight: 16,
          }}
        >
          Changing the language will update all app text immediately
        </Text>
      </ScrollView>
    </ScreenWrapper>
  )
}
