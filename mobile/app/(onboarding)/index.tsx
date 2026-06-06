import { useEffect } from "react"
import { View, Text, Image, Dimensions } from "react-native"
import { router } from "expo-router"
import { useTranslation } from "react-i18next"
import { ScreenWrapper } from "@/components/layout"
import { Shimmer } from "@/components/Shimmer"

const { height: SCREEN_HEIGHT } = Dimensions.get("window")

export default function WelcomeScreen() {
  const { t } = useTranslation()

  useEffect(() => {
    const timer = setTimeout(() => {
      router.push("/(onboarding)/permissions")
    }, 3000)
    return () => clearTimeout(timer)
  }, [])

  return (
    <ScreenWrapper withSafeArea={false}>
      <View style={{ flex: 1, backgroundColor: "#ffffff" }}>
        {/* Top Section containing Background Image */}
        <View style={{ height: SCREEN_HEIGHT * 0.45, width: "100%" }}>
          <Image
            source={require("../../assets/svgs/onboarding screen bacground.png")}
            style={{ width: "100%", height: "100%" }}
            resizeMode="cover"
          />
        </View>

        {/* Bottom container card (remaining ~55% height with negative margin to overlap top section) */}
        <View 
          className="bg-white rounded-t-[40px] px-6 pt-24 items-center justify-between pb-12 shadow-2xl"
          style={{ flex: 1, marginTop: -40, position: "relative" }}
        >
          {/* Overlapping Floating Logo Card Container */}
          <View 
            style={{ 
              position: "absolute",
              top: -64, // Half of logo card height (128px)
              left: 0,
              right: 0,
              alignItems: "center",
              zIndex: 10,
            }}
          >
            <View className="w-32 h-32 bg-white rounded-[32px] items-center justify-center shadow-lg elevation-5">
              <Image
                source={require("../../assets/svgs/onboarding_logo.png")}
                style={{ width: 80, height: 80 }}
                resizeMode="contain"
              />
            </View>
          </View>

          {/* Title & Subtitle */}
          <View className="items-center mt-2 w-full">
            <Text className="text-4xl font-bold text-slate-900 tracking-tight">
              {t("app.name")}
            </Text>
            <Text className="text-lg text-slate-600 text-center mt-6 leading-6 font-medium px-4">
              {t("app.tagline")}
            </Text>
          </View>

          <View className="mb-6 w-full max-w-[220px] gap-3">
            <Shimmer height={12} width="100%" borderRadius={999} />
            <Shimmer height={12} width="68%" borderRadius={999} />
          </View>
        </View>
      </View>
    </ScreenWrapper>
  )
}
