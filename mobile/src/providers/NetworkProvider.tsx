import { useEffect, type ReactNode } from "react"
import NetInfo from "@react-native-community/netinfo"
import { useNetworkStore } from "@/store/networkStore"
import { useSyncStore } from "@/store/syncStore"

type NetworkProviderProps = {
  children: ReactNode
}

export function NetworkProvider({ children }: NetworkProviderProps) {
  const { setConnectionInfo, setOnline, setOffline } = useNetworkStore()
  const setSyncing = useSyncStore((s) => s.setSyncing)

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setConnectionInfo({
        isConnected: state.isConnected ?? false,
        isInternetReachable: state.isInternetReachable ?? false,
        connectionType: state.type,
      })

      if (state.isConnected && state.isInternetReachable) {
        setOnline()
      } else {
        setOffline()
      }
    })

    return unsubscribe
  }, [setConnectionInfo, setOnline, setOffline, setSyncing])

  return <>{children}</>
}
