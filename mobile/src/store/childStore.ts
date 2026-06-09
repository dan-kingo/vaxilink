import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"
import AsyncStorage from "@react-native-async-storage/async-storage"

type ChildState = {
  selectedChildId: string | null
  setSelectedChildId: (id: string | null) => void
  clearSelectedChild: () => void
}

export const useChildStore = create<ChildState>()(
  persist(
    (set) => ({
      selectedChildId: null,
      setSelectedChildId: (id) => set({ selectedChildId: id }),
      clearSelectedChild: () => set({ selectedChildId: null }),
    }),
    {
      name: "vaxilink-selected-child",
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
)
