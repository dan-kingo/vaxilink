import React, { useRef, useEffect } from "react"
import { View, Text, Pressable, Animated, StyleSheet } from "react-native"
import { BottomTabBarProps } from "@react-navigation/bottom-tabs"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { colors } from "@/constants/theme"

function TabItem({
  route,
  isFocused,
  options,
  onPress,
  onLongPress,
  label,
}: {
  route: any
  isFocused: boolean
  options: any
  onPress: () => void
  onLongPress: () => void
  label: string
}) {
  const scaleAnim = useRef(new Animated.Value(isFocused ? 1 : 0)).current
  const translateYAnim = useRef(new Animated.Value(isFocused ? -24 : 0)).current

  useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: isFocused ? 1 : 0,
      useNativeDriver: true,
      damping: 15,
      stiffness: 200,
      mass: 0.5,
    }).start()

    Animated.spring(translateYAnim, {
      toValue: isFocused ? -24 : 0,
      useNativeDriver: true,
      damping: 15,
      stiffness: 200,
      mass: 0.5,
    }).start()
  }, [isFocused])

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={isFocused ? { selected: true } : {}}
      accessibilityLabel={options.tabBarAccessibilityLabel}
      onPress={onPress}
      onLongPress={onLongPress}
      style={styles.tabItem}
    >
      <Animated.View style={[styles.iconContainer, { transform: [{ translateY: translateYAnim }] }]}>
        <Animated.View
          style={[
            styles.activeBackground,
            {
              transform: [{ scale: scaleAnim }],
              opacity: scaleAnim.interpolate({
                inputRange: [0, 0.5, 1],
                outputRange: [0, 0.3, 1],
              }),
            },
          ]}
        />
        {options.tabBarIcon &&
          options.tabBarIcon({
            focused: isFocused,
            color: isFocused ? colors.white : "#7C8B9E",
            size: isFocused ? 26 : 24,
          })}
      </Animated.View>
      <Text style={[styles.tabLabel, { color: isFocused ? colors.primary : "#7C8B9E" }]}>
        {label}
      </Text>
    </Pressable>
  )
}

export function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets()

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      <View style={styles.tabBar}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key]
          const label =
            (options.tabBarLabel as string) ??
            (options.title as string) ??
            route.name

          const isFocused = state.index === index

          const onPress = () => {
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            })

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params)
            }
          }

          const onLongPress = () => {
            navigation.emit({
              type: "tabLongPress",
              target: route.key,
            })
          }

          return (
            <TabItem
              key={route.key}
              route={route}
              isFocused={isFocused}
              options={options}
              onPress={onPress}
              onLongPress={onLongPress}
              label={label}
            />
          )
        })}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: -6,
    },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 16,
  },
  tabBar: {
    flexDirection: "row",
    height: 70,
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingBottom: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  iconContainer: {
    alignItems: "center",
    justifyContent: "center",
    height: 36,
    width: 50,
  },
  iconContainerActive: {
    transform: [{ translateY: -24 }],
  },
  activeBackground: {
    position: "absolute",
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
    borderWidth: 4,
    borderColor: colors.surface,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: "600",
    marginTop: -2,
  },
})
