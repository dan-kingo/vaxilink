import { useState } from "react"
import { View, Text, Pressable, ScrollView, Switch } from "react-native"
import { useTranslation } from "react-i18next"
import { router } from "expo-router"
import { ArrowLeft, Bell, BellOff, Syringe, AlertTriangle, BookOpen, Megaphone } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { colors } from "@/constants/theme"
import { usePreferencesStore, type NotificationPreferences } from "@/store/preferencesStore"
import { ConfirmDialog } from "@/components/ConfirmDialog"

type NotificationItem = {
  key: keyof NotificationPreferences
  label: string
  description: string
  icon: React.ReactNode
}

export default function NotificationPreferencesScreen() {
  const { t } = useTranslation()
  const { notifications, setNotificationPreference } = usePreferencesStore()
  const [dialog, setDialog] = useState<{
    visible: boolean
    key: keyof NotificationPreferences
    newValue: boolean
  }>({ visible: false, key: "vaccinationReminders", newValue: false })

  const iconSize = 22
  const iconColor = colors.primary

  const items: NotificationItem[] = [
    {
      key: "vaccinationReminders",
      label: "Vaccination Reminders",
      description: "Get notified when a vaccination is due for your children",
      icon: <Bell size={iconSize} color={iconColor} />,
    },
    {
      key: "missedVaccinationAlerts",
      label: "Missed Vaccination Alerts",
      description: "Receive alerts if a scheduled vaccination is missed",
      icon: <AlertTriangle size={iconSize} color={colors.warning} />,
    },
    {
      key: "educationalTips",
      label: "Educational Tips",
      description: "Receive tips and information about child healthcare",
      icon: <BookOpen size={iconSize} color={iconColor} />,
    },
    {
      key: "generalUpdates",
      label: "General Updates",
      description: "News and announcements from VaxiLink",
      icon: <Megaphone size={iconSize} color={iconColor} />,
    },
  ]

  const handleToggle = (key: keyof NotificationPreferences, currentValue: boolean) => {
    const newValue = !currentValue
    setDialog({ visible: true, key, newValue })
  }

  const confirmToggle = () => {
    const { key, newValue } = dialog
    setNotificationPreference(key, newValue)
    setDialog({ visible: false, key: "vaccinationReminders", newValue: false })
  }

  const cancelToggle = () => {
    setDialog({ visible: false, key: "vaccinationReminders", newValue: false })
  }

  const getDialogMessage = () => {
    const { key, newValue } = dialog
    const item = items.find((i) => i.key === key)
    if (newValue) {
      return `Are you sure you want to enable "${item?.label}"? You will start receiving these notifications.`
    }
    return `Are you sure you want to disable "${item?.label}"? You will no longer receive these notifications.`
  }

  return (
    <ScreenWrapper>
      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 16,
          paddingTop: 12,
          paddingBottom: 12,
          borderBottomWidth: 1,
          borderBottomColor: colors.gray[100],
        }}
      >
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => ({
            width: 40,
            height: 40,
            borderRadius: 20,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: pressed ? colors.gray[100] : "transparent",
          })}
        >
          <ArrowLeft size={22} color={colors.gray[700]} />
        </Pressable>
        <Text
          style={{
            flex: 1,
            fontSize: 17,
            fontWeight: "700",
            color: colors.heading,
            marginLeft: 8,
          }}
        >
          Notification Preferences
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 40 }}
      >
        <Text
          style={{
            fontSize: 13,
            color: colors.gray[500],
            marginBottom: 16,
            lineHeight: 18,
          }}
        >
          Manage which notifications you receive. Changes take effect immediately.
        </Text>

        <View
          style={{
            backgroundColor: "#ffffff",
            borderRadius: 14,
            borderWidth: 1,
            borderColor: colors.gray[200],
            overflow: "hidden",
          }}
        >
          {items.map((item, idx) => {
            const isEnabled = notifications[item.key]
            return (
              <View
                key={item.key}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: 14,
                  paddingHorizontal: 16,
                  borderBottomWidth: idx < items.length - 1 ? 1 : 0,
                  borderBottomColor: colors.gray[100],
                }}
              >
                {/* Icon */}
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: isEnabled ? colors.primaryLight : colors.gray[100],
                    alignItems: "center",
                    justifyContent: "center",
                    marginRight: 14,
                  }}
                >
                  {isEnabled ? item.icon : <BellOff size={iconSize} color={colors.gray[400]} />}
                </View>

                {/* Text */}
                <View style={{ flex: 1, marginRight: 12 }}>
                  <Text
                    style={{
                      fontSize: 15,
                      fontWeight: "600",
                      color: colors.heading,
                    }}
                  >
                    {item.label}
                  </Text>
                  <Text
                    style={{
                      fontSize: 12,
                      color: colors.gray[500],
                      marginTop: 2,
                      lineHeight: 16,
                    }}
                  >
                    {item.description}
                  </Text>
                </View>

                {/* Switch */}
                <Switch
                  value={isEnabled}
                  onValueChange={() => handleToggle(item.key, isEnabled)}
                  trackColor={{ false: colors.gray[300], true: colors.primary }}
                  thumbColor="#ffffff"
                  style={{ transform: [{ scaleX: 0.85 }, { scaleY: 0.85 }] }}
                />
              </View>
            )
          })}
        </View>

        <Text
          style={{
            fontSize: 12,
            color: colors.gray[400],
            textAlign: "center",
            marginTop: 20,
            lineHeight: 16,
          }}
        >
          Your preferences are saved locally and will sync when you are online
        </Text>
      </ScrollView>

      <ConfirmDialog
        visible={dialog.visible}
        title="Change Notification Setting"
        message={getDialogMessage()}
        confirmLabel="Yes, Change"
        cancelLabel="Cancel"
        onConfirm={confirmToggle}
        onCancel={cancelToggle}
      />
    </ScreenWrapper>
  )
}
