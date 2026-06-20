import { Tabs } from "expo-router"
import { useTranslation } from "react-i18next"
import { CustomTabBar } from "@/components/navigation/CustomTabBar"
import { LayoutDashboard, Baby, Activity, Bell, User } from "lucide-react-native"

export default function HewTabLayout() {
  const { t } = useTranslation()

  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("hewTabs.dashboard"),
          tabBarIcon: ({ color, size }) => <LayoutDashboard color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="children"
        options={{
          title: t("hewTabs.children"),
          tabBarIcon: ({ color, size }) => <Baby color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="visits"
        options={{
          title: t("hewTabs.visits"),
          tabBarIcon: ({ color, size }) => <Activity color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="alerts"
        options={{
          title: t("hewTabs.alerts"),
          tabBarIcon: ({ color, size }) => <Bell color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t("hewTabs.profile"),
          tabBarIcon: ({ color, size }) => <User color={color} size={size} />,
        }}
      />
    </Tabs>
  )
}
