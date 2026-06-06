import { View, Text } from "react-native"
import { ScreenWrapper, Container } from "@/components/layout"

export default function ResetPasswordScreen() {
  return (
    <ScreenWrapper>
      <Container>
        <View className="flex-1 items-center justify-center gap-4">
          <Text className="text-2xl font-bold text-gray-800">Reset Password Screen</Text>
          <Text className="text-sm text-gray-500">Set a new password</Text>
        </View>
      </Container>
    </ScreenWrapper>
  )
}
