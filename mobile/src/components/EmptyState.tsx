import { View, Text } from "react-native"
import type { LucideIcon } from "lucide-react-native"
import { Inbox } from "lucide-react-native"

type EmptyStateProps = {
  icon?: LucideIcon
  title: string
  message?: string
}

export function EmptyState({ icon: Icon = Inbox, title, message }: EmptyStateProps) {
  return (
    <View className="flex-1 items-center justify-center px-8">
      <Icon size={48} color="#9ca3af" />
      <Text className="mt-4 text-lg font-semibold text-gray-500 text-center">{title}</Text>
      {message && <Text className="mt-1 text-sm text-gray-400 text-center">{message}</Text>}
    </View>
  )
}
