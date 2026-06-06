import { View, Text, Pressable } from "react-native"
import { router } from "expo-router"
import { ScreenWrapper, Container } from "@/components/layout"

export default function ForgotPasswordScreen() {
  return (
    <ScreenWrapper>
      <Container>
        <View className="flex-1 items-center justify-center gap-4">
          <Text className="text-2xl font-bold text-gray-800">Forgot Password Screen</Text>
          <Text className="text-sm text-gray-500">Password reset request</Text>
          <Pressable
            onPress={() => router.push("/(auth)/reset-password")}
            className="rounded-xl bg-blue-600 px-6 py-3"
          >
            <Text className="font-semibold text-white">Go to Reset Password</Text>
          </Pressable>
        </View>
      </Container>
    </ScreenWrapper>
  )
}
