import { View, Text } from "react-native"
import { ShimmerTextRows } from "./Shimmer"

type LoadingStateProps = {
  message?: string
  rows?: number
}

export function LoadingState({ message, rows = 3 }: LoadingStateProps) {
  return (
    <View className="flex-1 items-center justify-center px-8">
      <View className="w-full max-w-70">
        <ShimmerTextRows rows={rows} />
      </View>
      {message && <Text className="mt-3 text-sm text-gray-500">{message}</Text>}
    </View>
  )
}
