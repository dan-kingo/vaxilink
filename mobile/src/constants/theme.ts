export const colors = {
  primary: "#2588EB",
  primaryDark: "#1a6bb8",
  primaryLight: "#e8f0fe",
  success: "#24A86B",
  danger: "#EF4444",
  warning: "#F59E0B",
  heading: "#071426",
  body: "#111827",
  surface: "#F7FAFD",
  link: "#2D7FBE",
  white: "#ffffff",
  black: "#000000",
  border: "#d1d5db",
  borderLight: "#e5e7eb",
  placeholder: "#9ca3af",
  icon: "#6b7280",
  gray: {
    50: "#f9fafb",
    100: "#f3f4f6",
    200: "#e5e7eb",
    300: "#d1d5db",
    400: "#9ca3af",
    500: "#6b7280",
    600: "#4b5563",
    700: "#374151",
    800: "#1f2937",
    900: "#111827",
  },
} as const

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  "2xl": 48,
} as const

export const fontSize = {
  xs: 12,
  sm: 14,
  base: 16,
  lg: 18,
  xl: 20,
  "2xl": 24,
  "3xl": 30,
  "4xl": 36,
} as const

export const fontWeight = {
  normal: "400" as const,
  medium: "500" as const,
  semibold: "600" as const,
  bold: "700" as const,
}

export const borderRadius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
} as const
