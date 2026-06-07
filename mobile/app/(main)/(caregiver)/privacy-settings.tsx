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
      label: "Share Usage Data",
      description: "Help us improve VaxiLink by sharing anonymous usage statistics",
      icon: <Database size={iconSize} color={colors.primary} />,
    },
    {
      key: "saveOfflineRecords" as const,
      label: "Save Offline Records",
      description: "Keep vaccination records stored locally for offline access",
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
          Privacy Settings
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
          Control your privacy and data preferences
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

        {/* Reset Preferences */}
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
            Reset All Preferences
          </Text>
        </Pressable>
      </ScrollView>

      <ConfirmDialog
        visible={dialog.visible}
        title="Change Privacy Setting"
        message={
          dialog.key === "shareUsageData"
            ? dialog.newValue
              ? "Sharing usage data helps us improve VaxiLink. No personal information is collected."
              : "Disabling this will stop sharing anonymous usage data with us."
            : dialog.newValue
              ? "Vaccination records will be stored locally for offline access."
              : "Offline records will no longer be stored locally. Some features may not work without internet."
        }
        confirmLabel="Yes, Change"
        cancelLabel="Cancel"
        onConfirm={confirmToggle}
        onCancel={cancelToggle}
      />

      <ConfirmDialog
        visible={resetDialog}
        title="Reset All Preferences"
        message="This will reset all notification and privacy preferences to their default values. This action cannot be undone."
        confirmLabel="Reset"
        cancelLabel="Cancel"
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
