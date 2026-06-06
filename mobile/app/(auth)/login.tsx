import { View, Text, Pressable } from "react-native"
import { router } from "expo-router"
import { ScreenWrapper, Container } from "@/components/layout"

export default function LoginScreen() {
  return (
    <ScreenWrapper>
      <Container>
        <View className="flex-1 items-center justify-center gap-4">
          <Text className="text-2xl font-bold text-gray-800">Login Screen</Text>
          <Text className="text-sm text-gray-500">Authentication and session</Text>
          <Pressable
            onPress={() => router.push("/(auth)/register")}
            className="rounded-xl bg-blue-600 px-6 py-3"
          >
            <Text className="font-semibold text-white">Go to Register</Text>
          </Pressable>
        </View>
      </Container>
    </ScreenWrapper>
  )
}
