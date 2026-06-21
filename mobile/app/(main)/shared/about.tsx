import { View, Text, Pressable, ScrollView, Image, Linking } from "react-native"
import { useTranslation } from "react-i18next"
import { router } from "expo-router"
import { ArrowLeft, ExternalLink } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { colors } from "@/constants/theme"

const WEBSITE = "https://vaxilink.com"

export default function AboutScreen() {
  const { t } = useTranslation()

  const links = [
    { label: t("about.privacyPolicy"), url: `${WEBSITE}/privacy` },
    { label: t("about.termsOfService"), url: `${WEBSITE}/terms` },
    { label: t("about.openSourceLicenses"), url: `${WEBSITE}/licenses` },
  ]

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
          {t("about.title")}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 32,
          paddingBottom: 40,
          alignItems: "center",
        }}
      >
        <View
          style={{
            width: 96,
            height: 96,
            borderRadius: 24,
            backgroundColor: colors.primaryLight,
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 16,
            overflow: "hidden",
          }}
        >
          <Image
            source={require("@assets/svgs/onboarding_logo.png")}
            style={{ width: 64, height: 64 }}
            resizeMode="contain"
          />
        </View>

        <Text
          style={{
            fontSize: 22,
            fontWeight: "700",
            color: colors.heading,
            marginBottom: 4,
          }}
        >
          {t("app.name")}
        </Text>

        <Text
          style={{
            fontSize: 13,
            color: colors.gray[500],
            marginBottom: 24,
          }}
        >
          {t("about.version")}
        </Text>

        <View
          style={{
            backgroundColor: "#ffffff",
            borderRadius: 14,
            borderWidth: 1,
            borderColor: colors.gray[200],
            overflow: "hidden",
            width: "100%",
            marginBottom: 24,
          }}
        >
          <View
            style={{
              paddingVertical: 16,
              paddingHorizontal: 16,
              borderBottomWidth: 1,
              borderBottomColor: colors.gray[100],
            }}
          >
            <Text
              style={{
                fontSize: 14,
                color: colors.gray[600],
                lineHeight: 20,
              }}
            >
              {t("about.description")}
            </Text>
          </View>

          <View
            style={{
              paddingVertical: 16,
              paddingHorizontal: 16,
              borderBottomWidth: 1,
              borderBottomColor: colors.gray[100],
            }}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6 }}>
              <Text style={{ fontSize: 14, color: colors.gray[500] }}>{t("about.developer")}</Text>
              <Text style={{ fontSize: 14, fontWeight: "500", color: colors.heading }}>
                VaxiLink Team
              </Text>
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 14, color: colors.gray[500] }}>{t("about.country")}</Text>
              <Text style={{ fontSize: 14, fontWeight: "500", color: colors.heading }}>
                Ethiopia
              </Text>
            </View>
          </View>

          {links.map((link, idx) => (
            <Pressable
              key={link.label}
              onPress={() => Linking.openURL(link.url)}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                paddingVertical: 16,
                paddingHorizontal: 16,
                backgroundColor: pressed ? colors.gray[50] : "transparent",
                borderBottomWidth: idx < links.length - 1 ? 1 : 0,
                borderBottomColor: colors.gray[100],
              })}
            >
              <Text style={{ flex: 1, fontSize: 14, fontWeight: "500", color: colors.link }}>
                {link.label}
              </Text>
              <ExternalLink size={16} color={colors.gray[400]} />
            </Pressable>
          ))}
        </View>

        <Text
          style={{
            fontSize: 12,
            color: colors.gray[400],
            textAlign: "center",
            lineHeight: 16,
          }}
        >
          © 2026 VaxiLink. All rights reserved.
        </Text>
      </ScrollView>
    </ScreenWrapper>
  )
}
