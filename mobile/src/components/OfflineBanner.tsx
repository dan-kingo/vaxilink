import { View, Text } from "react-native"
import { useTranslation } from "react-i18next"
import { useNetworkStore } from "@/store/networkStore"
import { useSyncStore } from "@/store/syncStore"

export function OfflineBanner() {
  const { t } = useTranslation()
  const isConnected = useNetworkStore((s) => s.isConnected)
  const queue = useSyncStore((s) => s.queue)
  const isSyncing = useSyncStore((s) => s.isSyncing)
  const pendingCount = queue.filter((item) => item.status === "pending" || item.status === "failed").length

  if (isConnected && pendingCount === 0) return null

  return (
    <View className="px-4 py-2 bg-amber-50 border-b border-amber-200">
      {!isConnected ? (
        <Text className="text-sm text-amber-700 text-center font-medium">
          {t("offline.offline")}
        </Text>
      ) : isSyncing ? (
        <Text className="text-sm text-blue-700 text-center font-medium">
          {t("offline.syncing", { count: pendingCount })}
        </Text>
      ) : pendingCount > 0 ? (
        <Text className="text-sm text-amber-700 text-center font-medium">
          {t("offline.pendingSync", { count: pendingCount })}
        </Text>
      ) : null}
    </View>
  )
}
