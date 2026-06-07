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
  labelKey: string
  descKey: string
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
      labelKey: "notifications.vaccinationReminders",
      descKey: "notifications.vaccinationRemindersDesc",
      icon: <Bell size={iconSize} color={iconColor} />,
    },
    {
      key: "missedVaccinationAlerts",
      labelKey: "notifications.missedVaccinationAlerts",
      descKey: "notifications.missedVaccinationAlertsDesc",
      icon: <AlertTriangle size={iconSize} color={colors.warning} />,
    },
    {
      key: "educationalTips",
      labelKey: "notifications.educationalTips",
      descKey: "notifications.educationalTipsDesc",
      icon: <BookOpen size={iconSize} color={iconColor} />,
    },
    {
      key: "generalUpdates",
      labelKey: "notifications.generalUpdates",
      descKey: "notifications.generalUpdatesDesc",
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
    const label = item ? t(item.labelKey) : ""
    if (newValue) {
      return `${t("notifications.enableConfirm")} "${label}"?`
    }
    return `${t("notifications.disableConfirm")} "${label}"?`
  }

  return (
    <ScreenWrapper>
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
          {t("notifications.title")}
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
          {t("notifications.description")}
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

                <View style={{ flex: 1, marginRight: 12 }}>
                  <Text
                    style={{
                      fontSize: 15,
                      fontWeight: "600",
                      color: colors.heading,
                    }}
                  >
                    {t(item.labelKey)}
                  </Text>
                  <Text
                    style={{
                      fontSize: 12,
                      color: colors.gray[500],
                      marginTop: 2,
                      lineHeight: 16,
                    }}
                  >
                    {t(item.descKey)}
                  </Text>
                </View>

                <Pressable onPress={() => handleToggle(item.key, isEnabled)}>
                  <View pointerEvents="none">
                    <Switch
                      value={isEnabled}
                      trackColor={{ false: colors.gray[300], true: colors.primary }}
                      thumbColor="#ffffff"
                      style={{ transform: [{ scaleX: 0.85 }, { scaleY: 0.85 }] }}
                    />
                  </View>
                </Pressable>
              </View>
            )
          })}
        </View>

        {/* <Text
          style={{
            fontSize: 12,
            color: colors.gray[400],
            textAlign: "center",
            marginTop: 20,
            lineHeight: 16,
          }}
        >
          {t("notifications.savedLocally")}
        </Text> */}
      </ScrollView>

      <ConfirmDialog
        visible={dialog.visible}
        title={t("notifications.changeSetting")}
        message={getDialogMessage()}
        confirmLabel={t("notifications.yesChange")}
        cancelLabel={t("confirm.cancel")}
        onConfirm={confirmToggle}
        onCancel={cancelToggle}
      />
    </ScreenWrapper>
  )
}
