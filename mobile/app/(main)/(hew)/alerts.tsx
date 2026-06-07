import { View, Text } from "react-native"
import { ScreenWrapper } from "@/components/layout"

export default function AlertsScreen() {
  return (
    <ScreenWrapper>
      <View className="flex-1 items-center justify-center">
        <Text className="text-xl font-bold text-heading">Alerts</Text>
      </View>
    </ScreenWrapper>
  )
}
