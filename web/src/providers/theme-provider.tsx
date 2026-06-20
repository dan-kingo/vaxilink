"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps } from "react";

/**
 * Client wrapper around next-themes so the (server) root layout can opt the app
 * into class-based light/dark theming. Theme is toggled from Settings → System
 * Preferences and persisted by next-themes under the `theme` storage key.
 */
export function ThemeProvider({
  children,
  ...props
}: ComponentProps<typeof NextThemesProvider>) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}
