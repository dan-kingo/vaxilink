import { View, Text, TouchableOpacity } from "react-native"
import { AlertCircle } from "lucide-react-native"

type ErrorStateProps = {
  message?: string
  onRetry?: () => void
}

export function ErrorState({ message = "Something went wrong.", onRetry }: ErrorStateProps) {
  return (
    <View className="flex-1 items-center justify-center px-8">
      <AlertCircle size={48} color="#ef4444" />
      <Text className="mt-4 text-lg font-semibold text-gray-700 text-center">{message}</Text>
      {onRetry && (
        <TouchableOpacity
          onPress={onRetry}
          className="mt-4 rounded-lg bg-blue-600 px-6 py-2.5"
        >
          <Text className="text-sm font-semibold text-white">Try again</Text>
        </TouchableOpacity>
      )}
    </View>
  )
}
