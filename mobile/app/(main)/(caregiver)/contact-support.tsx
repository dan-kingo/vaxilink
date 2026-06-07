import { View, Text, Pressable, ScrollView, Linking } from "react-native"
import { useTranslation } from "react-i18next"
import { router } from "expo-router"
import { ArrowLeft, Phone, Mail, MessageCircle, Clock, ExternalLink } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { colors } from "@/constants/theme"

const contacts = [
  {
    icon: <Phone size={22} color={colors.primary} />,
    label: "Phone",
    value: "+251-11-000-0000",
    action: "Call",
    url: "tel:+251110000000",
  },
  {
    icon: <Mail size={22} color={colors.primary} />,
    label: "Email",
    value: "support@vaxilink.com",
    action: "Send Email",
    url: "mailto:support@vaxilink.com",
  },
  {
    icon: <MessageCircle size={22} color={colors.primary} />,
    label: "Live Chat",
    value: "Available during working hours",
    action: "Start Chat",
    url: "#",
  },
]

export default function ContactSupportScreen() {
  const { t } = useTranslation()

  const handleContact = (url: string) => {
    if (url !== "#") {
      Linking.openURL(url)
    }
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
          Contact Support
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 40 }}
      >
        {/* Working Hours */}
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
              Working Hours
            </Text>
            <Text
              style={{
                fontSize: 12,
                color: colors.gray[600],
                marginTop: 1,
              }}
            >
              Monday - Friday: 8:00 AM - 5:00 PM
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
          Reach out to us through any of the following channels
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
              {/* Icon */}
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

              {/* Text */}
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
          We aim to respond within 24 hours during working days
        </Text>
      </ScrollView>
    </ScreenWrapper>
  )
}
