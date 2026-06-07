import { View, Text } from "react-native"
import { ScreenWrapper } from "@/components/layout"

export default function ChildrenScreen() {
  return (
    <ScreenWrapper>
      <View className="flex-1 items-center justify-center">
        <Text className="text-xl font-bold text-heading">Children</Text>
      </View>
    </ScreenWrapper>
  )
}
