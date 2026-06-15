"use client";

import { useEffect } from "react";
import { useDashboardStore } from "@/store/dashboardStore";

/**
 * Sets the dashboard top-bar title/subtitle for the current page. Call once near
 * the top of a dashboard page component.
 */
export function usePageHeader(title: string, subtitle?: string) {
  const setHeader = useDashboardStore((s) => s.setHeader);

  useEffect(() => {
    setHeader({ title, subtitle });
  }, [title, subtitle, setHeader]);
}
