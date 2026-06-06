import { View, ActivityIndicator, Text } from "react-native"

type LoadingStateProps = {
  message?: string
}

export function LoadingState({ message }: LoadingStateProps) {
  return (
    <View className="flex-1 items-center justify-center">
      <ActivityIndicator size="large" color="#2563eb" />
      {message && <Text className="mt-3 text-sm text-gray-500">{message}</Text>}
    </View>
  )
}
