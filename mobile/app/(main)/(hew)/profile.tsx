import { View, Text } from "react-native"
import { ScreenWrapper } from "@/components/layout"

export default function ProfileScreen() {
  return (
    <ScreenWrapper>
      <View className="flex-1 items-center justify-center">
        <Text className="text-xl font-bold text-heading">Profile</Text>
      </View>
    </ScreenWrapper>
  )
}
