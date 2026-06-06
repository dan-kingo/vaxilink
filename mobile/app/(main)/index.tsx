import { View, Text } from "react-native"
import { useTranslation } from "react-i18next"
import { ScreenWrapper, Container } from "@/components/layout"

export default function HomeScreen() {
  const { t } = useTranslation()

  return (
    <ScreenWrapper>
      <Container>
        <View className="flex-1 items-center justify-center">
          <Text className="text-2xl font-semibold text-gray-800">{t("main.dashboard")}</Text>
          <Text className="mt-1 text-sm text-gray-400">{t("main.welcome")}</Text>
        </View>
      </Container>
    </ScreenWrapper>
  )
}
