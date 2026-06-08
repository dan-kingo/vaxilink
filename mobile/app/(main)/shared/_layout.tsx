import { Stack } from "expo-router";

export default function SharedLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="find-clinics" />
      <Stack.Screen name="clinic-details" />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="digital-cards" />
      <Stack.Screen name="feedback-history" />
      <Stack.Screen name="language-settings" />
      <Stack.Screen name="notification-preferences" />
      <Stack.Screen name="edit-profile" />
      <Stack.Screen name="privacy-settings" />
      <Stack.Screen name="about" />
      <Stack.Screen name="contact-support" />
      <Stack.Screen name="help-center" />
      <Stack.Screen name="change-password" />
    </Stack>
  );
}
