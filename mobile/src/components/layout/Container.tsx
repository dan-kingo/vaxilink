import { View } from "react-native"
import type { ViewProps } from "react-native"

type ContainerProps = ViewProps & {
  padded?: boolean
}

export function Container({ padded = true, style, children, ...props }: ContainerProps) {
  return (
    <View
      style={[
        { flex: 1 },
        padded && { paddingHorizontal: 16 },
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  )
}
