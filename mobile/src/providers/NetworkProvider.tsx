import { useEffect, useRef, type ReactNode } from "react"
import NetInfo from "@react-native-community/netinfo"
import { useTranslation } from "react-i18next"
import { useNetworkStore } from "@/store/networkStore"
import { useSyncStore } from "@/store/syncStore"
import { useToast } from "@/components/ToastProvider"

type NetworkProviderProps = {
  children: ReactNode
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
            title: t("status.backOnline"),
            message: pendingCount > 0 ? t("status.syncReady") : undefined,
            type: "success",
          })
        }
      } else {
        setOffline()
        if (wasOnline === true) {
          showToast({
            title: t("status.offlineMode"),
            message: t("offline.offline"),
            type: "offline",
            duration: 3200,
          })
        }
      }

      previousConnectedRef.current = isOnline
    })

    return unsubscribe
  }, [pendingCount, setConnectionInfo, setOnline, setOffline, setSyncing, showToast, t])

  return <>{children}</>
}
