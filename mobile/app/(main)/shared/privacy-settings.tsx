import { useState } from "react"
import { View, Text, Pressable, ScrollView, Switch } from "react-native"
import { useTranslation } from "react-i18next"
import { router } from "expo-router"
import { ArrowLeft, ShieldCheck, Database, Download } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { colors } from "@/constants/theme"
import { usePreferencesStore } from "@/store/preferencesStore"
import { ConfirmDialog } from "@/components/ConfirmDialog"

export default function PrivacySettingsScreen() {
  const { t } = useTranslation()
  const { privacy, setPrivacyPreference, resetPreferences } = usePreferencesStore()
  const [dialog, setDialog] = useState<{
    visible: boolean
    key: "shareUsageData" | "saveOfflineRecords" | null
    newValue: boolean
  }>({ visible: false, key: null, newValue: false })
  const [resetDialog, setResetDialog] = useState(false)

  const iconSize = 22

  const items = [
    {
      key: "shareUsageData" as const,
      labelKey: "privacy.shareUsageData",
      descKey: "privacy.shareUsageDataDesc",
      icon: <Database size={iconSize} color={colors.primary} />,
    },
    {
      key: "saveOfflineRecords" as const,
      labelKey: "privacy.saveOfflineRecords",
      descKey: "privacy.saveOfflineRecordsDesc",
      icon: <Download size={iconSize} color={colors.primary} />,
    },
  ]

  const handleToggle = (key: "shareUsageData" | "saveOfflineRecords", currentValue: boolean) => {
    const newValue = !currentValue
    setDialog({ visible: true, key, newValue })
  }

  const confirmToggle = () => {
    if (dialog.key) {
      setPrivacyPreference(dialog.key, dialog.newValue)
    }
    setDialog({ visible: false, key: null, newValue: false })
  }

  const cancelToggle = () => {
    setDialog({ visible: false, key: null, newValue: false })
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
          {t("privacy.title")}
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
          {t("privacy.description")}
        </Text>

        <View
          style={{
            backgroundColor: "#ffffff",
            borderRadius: 14,
            borderWidth: 1,
            borderColor: colors.gray[200],
            overflow: "hidden",
            marginBottom: 24,
          }}
        >
          {items.map((item, idx) => {
            const isEnabled = privacy[item.key]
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
                    backgroundColor: colors.primaryLight,
                    alignItems: "center",
                    justifyContent: "center",
                    marginRight: 14,
                  }}
                >
                  {item.icon}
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

        <Pressable
          onPress={() => setResetDialog(true)}
          style={({ pressed }) => ({
            borderRadius: 14,
            borderWidth: 1.5,
            borderColor: colors.danger,
            paddingVertical: 14,
            alignItems: "center",
            backgroundColor: pressed ? "#fef2f2" : "transparent",
          })}
        >
          <Text
            style={{
              fontSize: 15,
              fontWeight: "600",
              color: colors.danger,
            }}
          >
            {t("privacy.resetPreferences")}
          </Text>
        </Pressable>
      </ScrollView>

      <ConfirmDialog
        visible={dialog.visible}
        title={t("privacy.changeSetting")}
        message={
          dialog.key === "shareUsageData"
            ? dialog.newValue
              ? t("confirm.enableUsageData")
              : t("confirm.disableUsageData")
            : dialog.newValue
              ? t("confirm.enableOfflineRecords")
              : t("confirm.disableOfflineRecords")
        }
        confirmLabel={t("confirm.yesChange")}
        cancelLabel={t("confirm.cancel")}
        onConfirm={confirmToggle}
        onCancel={cancelToggle}
      />

      <ConfirmDialog
        visible={resetDialog}
        title={t("confirm.resetTitle")}
        message={t("confirm.resetMessage")}
        confirmLabel={t("confirm.reset")}
        cancelLabel={t("confirm.cancel")}
        destructive
        onConfirm={() => {
          resetPreferences()
          setResetDialog(false)
        }}
        onCancel={() => setResetDialog(false)}
      />
    </ScreenWrapper>
  )
}
