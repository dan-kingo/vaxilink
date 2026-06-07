import { View, Text, Pressable, ScrollView, Linking } from "react-native"
import { useTranslation } from "react-i18next"
import { router } from "expo-router"
import { ArrowLeft, Phone, Mail, MessageCircle, Clock, ExternalLink } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { colors } from "@/constants/theme"

export default function ContactSupportScreen() {
  const { t } = useTranslation()

  const contacts = [
    {
      icon: <Phone size={22} color={colors.primary} />,
      label: t("contact.phone"),
      value: "+251-11-000-0000",
      action: t("contact.call"),
      url: "tel:+251110000000",
    },
    {
      icon: <Mail size={22} color={colors.primary} />,
      label: t("contact.email"),
      value: "support@vaxilink.com",
      action: t("contact.sendEmail"),
      url: "mailto:support@vaxilink.com",
    },
    {
      icon: <MessageCircle size={22} color={colors.primary} />,
      label: t("contact.liveChat"),
      value: t("contact.liveChatDesc"),
      action: t("contact.startChat"),
      url: "#",
    },
  ]

  const handleContact = (url: string) => {
    if (url !== "#") {
      Linking.openURL(url)
    }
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
          {t("contact.title")}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 40 }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: colors.primaryLight,
            borderRadius: 12,
            padding: 14,
            marginBottom: 20,
          }}
        >
          <Clock size={20} color={colors.primary} />
          <View style={{ marginLeft: 12, flex: 1 }}>
            <Text
              style={{
                fontSize: 13,
                fontWeight: "600",
                color: colors.primary,
              }}
            >
              {t("contact.workingHours")}
            </Text>
            <Text
              style={{
                fontSize: 12,
                color: colors.gray[600],
                marginTop: 1,
              }}
            >
              {t("contact.workingHoursDetail")}
            </Text>
          </View>
        </View>

        <Text
          style={{
            fontSize: 13,
            color: colors.gray[500],
            marginBottom: 14,
            lineHeight: 18,
          }}
        >
          {t("contact.description")}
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
          {contacts.map((contact, idx) => (
            <Pressable
              key={contact.label}
              onPress={() => handleContact(contact.url)}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                paddingVertical: 16,
                paddingHorizontal: 16,
                backgroundColor: pressed ? colors.gray[50] : "transparent",
                borderBottomWidth: idx < contacts.length - 1 ? 1 : 0,
                borderBottomColor: colors.gray[100],
              })}
            >
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: colors.primaryLight,
                  alignItems: "center",
                  justifyContent: "center",
                  marginRight: 14,
                }}
              >
                {contact.icon}
              </View>

              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "600",
                    color: colors.heading,
                  }}
                >
                  {contact.label}
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    color: colors.gray[500],
                    marginTop: 1,
                  }}
                >
                  {contact.value}
                </Text>
              </View>

              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "500",
                    color: colors.primary,
                  }}
                >
                  {contact.action}
                </Text>
                <ExternalLink size={14} color={colors.primary} />
              </View>
            </Pressable>
          ))}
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
          {t("contact.responseTime")}
        </Text>
      </ScrollView>
    </ScreenWrapper>
  )
}
