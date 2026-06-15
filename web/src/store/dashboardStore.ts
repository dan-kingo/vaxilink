import { create } from "zustand";

interface DashboardState {
  /** Page title shown in the top bar. */
  title: string;
  /** Supporting line shown beneath the title. */
  subtitle: string;
  setHeader: (header: { title: string; subtitle?: string }) => void;
}

export const useDashboardStore = create<DashboardState>((set) => ({
  title: "Dashboard",
  subtitle: "",
  setHeader: ({ title, subtitle = "" }) => set({ title, subtitle }),
}));
