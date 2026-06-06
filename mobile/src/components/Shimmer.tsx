import { useEffect, useRef, useState } from "react"
import { Animated, Easing, View } from "react-native"
import type { ViewStyle } from "react-native"

type ShimmerProps = {
  width?: number | `${number}%`
  height?: number
  borderRadius?: number
  style?: ViewStyle
}

export function Shimmer({ width = "100%", height = 16, borderRadius = 8, style }: ShimmerProps) {
  const [measuredWidth, setMeasuredWidth] = useState(typeof width === "number" ? width : 0)
  const progress = useRef(new Animated.Value(0)).current

  useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: 1300,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }),
    )

    animation.start()
    return () => animation.stop()
  }, [progress])

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-(measuredWidth || 240), measuredWidth || 240],
  })

  return (
    <View
      className="overflow-hidden bg-gray-100"
      onLayout={(event) => {
        if (typeof width !== "number") setMeasuredWidth(event.nativeEvent.layout.width)
      }}
      style={[{ width, height, borderRadius }, style]}
    >
      <Animated.View
        className="absolute bottom-0 top-0 bg-white/70"
        style={{
          width: Math.max(measuredWidth * 0.42, 72),
          transform: [{ translateX }, { skewX: "-18deg" }],
        }}
      />
    </View>
  )
}

export function ShimmerTextRows({ rows = 3 }: { rows?: number }) {
  return (
    <View className="w-full gap-3">
      {Array.from({ length: rows }).map((_, index) => (
        <Shimmer
          key={index}
          height={14}
          width={index === rows - 1 ? "68%" : "100%"}
          borderRadius={999}
        />
      ))}
    </View>
  )
}

export function ShimmerProfileCard() {
  return (
    <View className="mt-4 w-full max-w-[280px] rounded-xl bg-gray-50 px-6 py-4">
      <View className="items-center gap-3">
        <Shimmer width="72%" height={18} borderRadius={999} />
        <Shimmer width="42%" height={14} borderRadius={999} />
        <Shimmer width="56%" height={12} borderRadius={999} />
      </View>
    </View>
  )
}
