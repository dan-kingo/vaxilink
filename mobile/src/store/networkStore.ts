import { create } from "zustand"

type NetworkState = {
  isConnected: boolean
  isInternetReachable: boolean
  connectionType: string | null
}

type NetworkActions = {
  setOnline: () => void
  setOffline: () => void
  setConnectionInfo: (info: Partial<NetworkState>) => void
}

export const useNetworkStore = create<NetworkState & NetworkActions>((set) => ({
  isConnected: true,
  isInternetReachable: true,
  connectionType: null,

  setOnline: () => set({ isConnected: true, isInternetReachable: true }),
  setOffline: () => set({ isConnected: false, isInternetReachable: false }),
  setConnectionInfo: (info) => set(info),
}))
