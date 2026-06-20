import { Stack } from "expo-router"

export default function HewLayout() {
  // Stack mirrors the caregiver structure: the (tabs) group holds the 5 tab
  // screens; detail/form screens are pushed on top. Keeping these out of the
  // Tabs navigator prevents them from rendering as stray tab bar items.
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="child-detail" />
      <Stack.Screen name="record-vaccine" />
      <Stack.Screen name="visit-form" />
      <Stack.Screen name="follow-ups" />
      <Stack.Screen name="my-assignments" />
      <Stack.Screen name="my-kebeles" />
      <Stack.Screen name="activity-log" />
    </Stack>
  )
}
