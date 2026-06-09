import { useEffect } from "react";
import { Stack, router } from "expo-router";
import { useAuthStore } from "@/store/authStore";

export default function MainLayout() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/(auth)/login");
    }
  }, [isAuthenticated]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(caregiver)" options={{ headerShown: false }} />
      <Stack.Screen name="(hew)" options={{ headerShown: false }} />
    </Stack>
  );
}
