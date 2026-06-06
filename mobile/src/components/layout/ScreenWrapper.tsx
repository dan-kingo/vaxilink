import { View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import type { ViewProps } from "react-native"

type ScreenWrapperProps = ViewProps & {
  withSafeArea?: boolean
}

export function ScreenWrapper({
  withSafeArea = true,
  style,
  children,
  ...props
}: ScreenWrapperProps) {
  const insets = useSafeAreaInsets()

  return (
    <View
      style={[
        { flex: 1, backgroundColor: "#ffffff" },
        withSafeArea && { paddingTop: insets.top, paddingBottom: insets.bottom },
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  )
}
