import { View, Text } from "react-native"
import { ScreenWrapper, Container } from "@/components/layout"

export default function HomeScreen() {
  return (
    <ScreenWrapper>
      <Container>
        <View className="flex-1 items-center justify-center">
          <Text className="text-2xl font-semibold text-gray-800">Dashboard</Text>
          <Text className="mt-1 text-sm text-gray-400">Welcome to VaxiLink</Text>
        </View>
      </Container>
    </ScreenWrapper>
  )
}
