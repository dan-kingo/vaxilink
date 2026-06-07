import { useState } from "react"
import { View, Text, Pressable, ScrollView } from "react-native"
import { useTranslation } from "react-i18next"
import { router } from "expo-router"
import { ArrowLeft, ChevronDown, ChevronUp } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { colors } from "@/constants/theme"

const faqKeys = [
  { q: "help.faqRegister", a: "help.faqRegisterAnswer" },
  { q: "help.faqSchedule", a: "help.faqScheduleAnswer" },
  { q: "help.faqOffline", a: "help.faqOfflineAnswer" },
  { q: "help.faqLanguage", a: "help.faqLanguageAnswer" },
  { q: "help.faqReminders", a: "help.faqRemindersAnswer" },
  { q: "help.faqUpdate", a: "help.faqUpdateAnswer" },
] as const

export default function HelpCenterScreen() {
  const { t } = useTranslation()
  const [expandedId, setExpandedId] = useState<number | null>(null)

  const toggleFaq = (idx: number) => {
    setExpandedId(expandedId === idx ? null : idx)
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
        <Text
          style={{
            flex: 1,
            fontSize: 17,
            fontWeight: "700",
            color: colors.heading,
            marginLeft: 8,
          }}
        >
          {t("help.title")}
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
          {t("help.description")}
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
          {faqKeys.map((faq, idx) => {
            const isExpanded = expandedId === idx
            return (
              <View
                key={idx}
                style={{
                  borderBottomWidth: idx < faqKeys.length - 1 ? 1 : 0,
                  borderBottomColor: colors.gray[100],
                }}
              >
                <Pressable
                  onPress={() => toggleFaq(idx)}
                  style={({ pressed }) => ({
                    flexDirection: "row",
                    alignItems: "center",
                    paddingVertical: 16,
                    paddingHorizontal: 16,
                    backgroundColor: pressed ? colors.gray[50] : "transparent",
                  })}
                >
                  <Text
                    style={{
                      flex: 1,
                      fontSize: 14,
                      fontWeight: "600",
                      color: colors.heading,
                      lineHeight: 20,
                    }}
                  >
                    {t(faq.q)}
                  </Text>
                  {isExpanded ? (
                    <ChevronUp size={18} color={colors.gray[400]} />
                  ) : (
                    <ChevronDown size={18} color={colors.gray[400]} />
                  )}
                </Pressable>

                {isExpanded && (
                  <View
                    style={{
                      paddingHorizontal: 16,
                      paddingBottom: 16,
                      paddingTop: 0,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        color: colors.gray[600],
                        lineHeight: 20,
                      }}
                    >
                      {t(faq.a)}
                    </Text>
                  </View>
                )}
              </View>
            )
          })}
        </View>
      </ScrollView>
    </ScreenWrapper>
  )
}
