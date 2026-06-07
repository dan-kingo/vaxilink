import { useState } from "react"
import { View, Text, Pressable, ScrollView } from "react-native"
import { useTranslation } from "react-i18next"
import { router } from "expo-router"
import { ArrowLeft, ChevronDown, ChevronUp, Search } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { colors } from "@/constants/theme"

const faqs = [
  {
    question: "How do I register my child?",
    answer:
      "From the home screen, tap on 'Children' then tap the '+' button to add a new child. Fill in the required details and save.",
  },
  {
    question: "How do I view my child's vaccination schedule?",
    answer:
      "Navigate to the 'Schedule' tab from the bottom navigation. You'll see all upcoming and past vaccinations for your children.",
  },
  {
    question: "What happens when I'm offline?",
    answer:
      "VaxiLink works fully offline. All records are saved locally and will sync automatically when you have an internet connection.",
  },
  {
    question: "How do I change my language preference?",
    answer:
      "Go to Profile > Language Settings and select your preferred language. The interface will update immediately.",
  },
  {
    question: "How do I get vaccination reminders?",
    answer:
      "Go to Profile > Notification Preferences and enable 'Vaccination Reminders'. You'll receive notifications when vaccinations are due.",
  },
  {
    question: "Can I update my child's information?",
    answer:
      "Yes, go to the Children tab, select the child you want to update, and tap 'Edit' to modify their details.",
  },
]

export default function HelpCenterScreen() {
  const { t } = useTranslation()
  const [expandedId, setExpandedId] = useState<number | null>(null)

  const toggleFaq = (idx: number) => {
    setExpandedId(expandedId === idx ? null : idx)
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
          Help Center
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
          Frequently asked questions to help you get the most out of VaxiLink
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
          {faqs.map((faq, idx) => {
            const isExpanded = expandedId === idx
            return (
              <View
                key={idx}
                style={{
                  borderBottomWidth: idx < faqs.length - 1 ? 1 : 0,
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
                    {faq.question}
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
                      {faq.answer}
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
