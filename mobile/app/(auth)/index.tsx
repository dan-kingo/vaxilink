import { View, Text } from "react-native"
import { ScreenWrapper, Container } from "@/components/layout"

export default function AuthScreen() {
  return (
    <ScreenWrapper>
      <Container>
        <View className="flex-1 items-center justify-center">
          <Text className="text-4xl font-bold text-blue-600">VaxiLink</Text>
          <Text className="mt-2 text-base text-gray-500">Sign in to continue</Text>
        </View>
      </Container>
    </ScreenWrapper>
  )
}
