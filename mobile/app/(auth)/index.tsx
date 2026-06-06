import { Dimensions, Image, Pressable, Text, View } from "react-native"
import { router } from "expo-router"
import { ScreenWrapper } from "@/components/layout"

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window")

const backgroundImage = require("../../assets/svgs/onboarding screen bacground.png")
const vaxilinkLogo = require("../../assets/svgs/vaxilink logo.png")

const heroHeight = SCREEN_HEIGHT * 0.45
const wordmarkWidth = Math.min(SCREEN_WIDTH * 0.76, 330)
const wordmarkHeight = wordmarkWidth * (292 / 854)

export default function AuthScreen() {
  const handleGetStarted = () => {
    router.push("/(auth)/login")
  }

  return (
    <ScreenWrapper withSafeArea={false}>
      <View className="flex-1 bg-white">
        <View style={{ height: heroHeight, width: "100%" }}>
          <Image
            source={backgroundImage}
            style={{ height: "100%", width: "100%" }}
            resizeMode="cover"
          />
        </View>

        <View
          className="flex-1 items-center rounded-t-[38px] bg-white px-8 shadow-2xl"
          style={{
            marginTop: -40,
            paddingTop: 132,
            shadowColor: "#94a3b8",
            shadowOffset: { width: 0, height: -8 },
            shadowOpacity: 0.18,
            shadowRadius: 24,
            elevation: 16,
          }}
        >
          <View className="w-full items-center">
            <Image
              source={vaxilinkLogo}
              style={{ width: wordmarkWidth, height: wordmarkHeight }}
              resizeMode="contain"
            />
            <Text
              className="mt-5 text-center font-medium text-[#071426]"
              style={{ fontSize: 25, lineHeight: 32 }}
            >
              Protecting Every Child{"\n"}Through Timely Vaccination
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={handleGetStarted}
            className="absolute bottom-12 h-14 w-full max-w-[320px] items-center justify-center rounded-2xl bg-[#2563EB]"
            style={({ pressed }) => [{ opacity: pressed ? 0.86 : 1 }]}
          >
            <Text className="text-lg font-semibold text-white">Get Started</Text>
          </Pressable>
        </View>
      </View>
    </ScreenWrapper>
  )
}
