import { View, Text } from "react-native"
import { ScreenWrapper } from "@/components/layout"
import { NotificationBell } from "@/components/NotificationBell"

export default function VisitsScreen() {
  return (
    <ScreenWrapper>
      <NotificationBell />
      <View className="flex-1 items-center justify-center">
        <Text className="text-xl font-bold text-heading">Visits</Text>
      </View>
    </ScreenWrapper>
  )
}
