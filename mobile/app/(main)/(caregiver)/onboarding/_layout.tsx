import { Stack } from "expo-router"
import { Platform } from "react-native"

export default function OnboardingLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: Platform.OS === "ios" ? "slide_from_right" : "slide_from_right",
        animationDuration: 350,
      }}
    >
      <Stack.Screen name="household" />
      <Stack.Screen name="emergency-contact" />
      <Stack.Screen name="photo" />
    </Stack>
  )
}
