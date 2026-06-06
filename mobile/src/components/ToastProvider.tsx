import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import { Animated, Pressable, Text, View } from "react-native"
import { CheckCircle2, Info, TriangleAlert, WifiOff } from "lucide-react-native"
import type { ReactNode } from "react"
import { useSafeAreaInsets } from "react-native-safe-area-context"

type ToastType = "success" | "error" | "info" | "offline"

type ToastOptions = {
  title: string
  message?: string
  type?: ToastType
  duration?: number
}

type ToastState = Required<Pick<ToastOptions, "title" | "type" | "duration">> & {
  id: number
  message?: string
}

type ToastContextValue = {
  showToast: (options: ToastOptions) => void
  dismissToast: () => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const toastStyles: Record<ToastType, { icon: typeof Info; color: string; border: string; bg: string }> = {
  error: {
    icon: TriangleAlert,
    color: "#dc2626",
    border: "#fecaca",
    bg: "#fef2f2",
  },
  info: {
    icon: Info,
    color: "#2563eb",
    border: "#bfdbfe",
    bg: "#eff6ff",
  },
  offline: {
    icon: WifiOff,
    color: "#d97706",
    border: "#fde68a",
    bg: "#fffbeb",
  },
  success: {
    icon: CheckCircle2,
    color: "#16a34a",
    border: "#bbf7d0",
    bg: "#f0fdf4",
  },
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets()
  const [toast, setToast] = useState<ToastState | null>(null)
  const translateY = useRef(new Animated.Value(-120)).current
  const opacity = useRef(new Animated.Value(0)).current
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastToastRef = useRef<{ key: string; shownAt: number } | null>(null)

  const dismissToast = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)

    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -120,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(() => setToast(null))
  }, [opacity, translateY])

  const showToast = useCallback(
    ({ title, message, type = "info", duration = 2600 }: ToastOptions) => {
      const now = Date.now()
      const key = `${type}:${title}:${message ?? ""}`

      if (lastToastRef.current?.key === key && now - lastToastRef.current.shownAt < 2500) {
        return
      }

      lastToastRef.current = { key, shownAt: now }
      if (timeoutRef.current) clearTimeout(timeoutRef.current)

      setToast({ id: now, title, message, type, duration })

      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          damping: 18,
          stiffness: 180,
          mass: 0.8,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 160,
          useNativeDriver: true,
        }),
      ]).start()

      timeoutRef.current = setTimeout(dismissToast, duration)
    },
    [dismissToast, opacity, translateY],
  )

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [])

  const value = useMemo(() => ({ dismissToast, showToast }), [dismissToast, showToast])
  const style = toast ? toastStyles[toast.type] : toastStyles.info
  const Icon = style.icon

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast && (
        <View pointerEvents="box-none" className="absolute left-0 right-0 z-50 px-4" style={{ top: insets.top + 10 }}>
          <Animated.View style={{ opacity, transform: [{ translateY }] }}>
            <Pressable
              accessibilityRole="button"
              onPress={dismissToast}
              className="flex-row items-start gap-3 rounded-2xl border px-4 py-3 shadow-lg"
              style={{ backgroundColor: style.bg, borderColor: style.border }}
            >
              <Icon size={20} color={style.color} />
              <View className="flex-1">
                <Text className="text-sm font-semibold text-gray-900">{toast.title}</Text>
                {toast.message && (
                  <Text className="mt-0.5 text-xs leading-4 text-gray-600">{toast.message}</Text>
                )}
              </View>
            </Pressable>
          </Animated.View>
        </View>
      )}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)

  if (!context) {
    throw new Error("useToast must be used within ToastProvider")
  }

  return context
}
