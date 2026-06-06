import { Stack } from "expo-router"

export default function AuthLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen
        name="login"
        options={{
          headerShown: true,
          headerTitle: "Login",
          headerBackTitle: "Back",
        }}
      />
      <Stack.Screen
        name="register"
        options={{
          headerShown: true,
          headerTitle: "Register",
          headerBackTitle: "Back",
        }}
      />
      <Stack.Screen
        name="forgot-password"
        options={{
          headerShown: true,
          headerTitle: "Forgot Password",
          headerBackTitle: "Back",
        }}
      />
      <Stack.Screen
        name="reset-password"
        options={{
          headerShown: true,
          headerTitle: "Reset Password",
          headerBackTitle: "Back",
        }}
      />
    </Stack>
  )
}
