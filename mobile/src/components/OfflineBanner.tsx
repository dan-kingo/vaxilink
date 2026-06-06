import { View, Text } from "react-native"
import { useNetworkStore } from "@/store/networkStore"
import { useSyncStore } from "@/store/syncStore"

export function OfflineBanner() {
  const isConnected = useNetworkStore((s) => s.isConnected)
  const queue = useSyncStore((s) => s.queue)
  const isSyncing = useSyncStore((s) => s.isSyncing)
  const pendingCount = queue.filter((item) => item.status === "pending" || item.status === "failed").length

  if (isConnected && pendingCount === 0) return null

  return (
    <View className="px-4 py-2 bg-amber-50 border-b border-amber-200">
      {!isConnected ? (
        <Text className="text-sm text-amber-700 text-center font-medium">
          You are offline. Changes will sync when connected.
        </Text>
      ) : isSyncing ? (
        <Text className="text-sm text-blue-700 text-center font-medium">
          Syncing {pendingCount} change{pendingCount !== 1 ? "s" : ""}...
        </Text>
      ) : pendingCount > 0 ? (
        <Text className="text-sm text-amber-700 text-center font-medium">
          {pendingCount} change{pendingCount !== 1 ? "s" : ""} pending sync
        </Text>
      ) : null}
    </View>
  )
}
