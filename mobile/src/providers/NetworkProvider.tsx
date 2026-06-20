import { useEffect, useRef, type ReactNode } from "react"
import NetInfo from "@react-native-community/netinfo"
import { useTranslation } from "react-i18next"
import { useNetworkStore } from "@/store/networkStore"
import { useSyncStore } from "@/store/syncStore"
import { useToast } from "@/components/ToastProvider"
import { flushQueue } from "@/offline/syncEngine"

type NetworkProviderProps = {
  children: ReactNode
}

function safeT(t: (key: string) => string, key: string, fallback: string): string {
  const val = t(key)
  return val === key ? fallback : val
}

export function NetworkProvider({ children }: NetworkProviderProps) {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const { setConnectionInfo, setOnline, setOffline } = useNetworkStore()
  const setSyncing = useSyncStore((s) => s.setSyncing)
  const pendingCount = useSyncStore((s) => s.queue.filter((item) => item.status === "pending" || item.status === "failed").length)
  const previousConnectedRef = useRef<boolean | null>(null)

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      const isOnline = !!state.isConnected && !!state.isInternetReachable
      const wasOnline = previousConnectedRef.current

      setConnectionInfo({
        isConnected: state.isConnected ?? false,
        isInternetReachable: state.isInternetReachable ?? false,
        connectionType: state.type,
      })

      if (isOnline) {
        setOnline()
        if (wasOnline === false) {
          showToast({
            title: safeT(t, "status.backOnline", "Back online"),
            message: pendingCount > 0 ? safeT(t, "status.syncReady", "Pending changes will sync now.") : undefined,
            type: "success",
          })
          // Drain the offline queue as soon as connectivity is restored.
          if (pendingCount > 0) void flushQueue()
        }
      } else {
        setOffline()
        if (wasOnline === true) {
          showToast({
            title: safeT(t, "status.offlineMode", "Offline mode"),
            message: safeT(t, "offline.offline", "You are offline."),
            type: "offline",
            duration: 3200,
          })
        }
      }

      previousConnectedRef.current = isOnline
    })

    return unsubscribe
  }, [pendingCount, setConnectionInfo, setOnline, setOffline, setSyncing, showToast, t])

  // On launch, flush any items persisted from a previous session.
  useEffect(() => {
    if (useNetworkStore.getState().isConnected && pendingCount > 0) {
      void flushQueue()
    }
    // Run once on mount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return <>{children}</>
}
