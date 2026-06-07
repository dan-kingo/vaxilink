import { useState } from "react"
import { View, Text, Pressable, ScrollView, TextInput, ActivityIndicator } from "react-native"
import { useTranslation } from "react-i18next"
import { router } from "expo-router"
import { ArrowLeft, Lock, Eye, EyeOff, CheckCircle2, XCircle } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { useChangePassword } from "@/hooks/useAuth"
import { colors } from "@/constants/theme"

export default function ChangePasswordScreen() {
  const { t } = useTranslation()
  const changePassword = useChangePassword()

  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const isSaving = changePassword.isPending

  const hasMinLength = newPassword.length >= 8
  const passwordsMatch = newPassword === confirmPassword && confirmPassword.length > 0
  const canSave = currentPassword.length > 0 && hasMinLength && passwordsMatch

  const handleSave = async () => {
    if (!canSave) return
    await changePassword.mutateAsync({
      currentPassword,
      newPassword,
    })
    router.back()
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
          {t("changePassword.title")}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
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
          {/* Current Password */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingVertical: 12,
              paddingHorizontal: 16,
              borderBottomWidth: 1,
              borderBottomColor: colors.gray[100],
            }}
          >
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: colors.primaryLight,
                alignItems: "center",
                justifyContent: "center",
                marginRight: 12,
              }}
            >
              <Lock size={18} color={colors.primary} />
            </View>
            <TextInput
              value={currentPassword}
              onChangeText={setCurrentPassword}
              placeholder={t("changePassword.currentPassword")}
              placeholderTextColor={colors.gray[400]}
              secureTextEntry={!showCurrent}
              style={{
                flex: 1,
                fontSize: 15,
                color: colors.gray[800],
                paddingVertical: 0,
              }}
            />
            <Pressable onPress={() => setShowCurrent(!showCurrent)}>
              {showCurrent ? (
                <EyeOff size={20} color={colors.gray[400]} />
              ) : (
                <Eye size={20} color={colors.gray[400]} />
              )}
            </Pressable>
          </View>

          {/* New Password */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingVertical: 12,
              paddingHorizontal: 16,
              borderBottomWidth: 1,
              borderBottomColor: colors.gray[100],
            }}
          >
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: colors.gray[100],
                alignItems: "center",
                justifyContent: "center",
                marginRight: 12,
              }}
            >
              <Lock size={18} color={colors.gray[500]} />
            </View>
            <TextInput
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder={t("changePassword.newPassword")}
              placeholderTextColor={colors.gray[400]}
              secureTextEntry={!showNew}
              style={{
                flex: 1,
                fontSize: 15,
                color: colors.gray[800],
                paddingVertical: 0,
              }}
            />
            <Pressable onPress={() => setShowNew(!showNew)}>
              {showNew ? (
                <EyeOff size={20} color={colors.gray[400]} />
              ) : (
                <Eye size={20} color={colors.gray[400]} />
              )}
            </Pressable>
          </View>

          {/* Confirm New Password */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingVertical: 12,
              paddingHorizontal: 16,
            }}
          >
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: colors.gray[100],
                alignItems: "center",
                justifyContent: "center",
                marginRight: 12,
              }}
            >
              <Lock size={18} color={colors.gray[500]} />
            </View>
            <TextInput
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder={t("changePassword.confirmNewPassword")}
              placeholderTextColor={colors.gray[400]}
              secureTextEntry={!showConfirm}
              style={{
                flex: 1,
                fontSize: 15,
                color: colors.gray[800],
                paddingVertical: 0,
              }}
            />
            <Pressable onPress={() => setShowConfirm(!showConfirm)}>
              {showConfirm ? (
                <EyeOff size={20} color={colors.gray[400]} />
              ) : (
                <Eye size={20} color={colors.gray[400]} />
              )}
            </Pressable>
          </View>
        </View>

        {/* Password requirements */}
        <View style={{ marginBottom: 24, gap: 10 }}>
          <Text
            style={{
              fontSize: 13,
              fontWeight: "700",
              color: colors.gray[500],
              textTransform: "uppercase",
              letterSpacing: 0.5,
              marginBottom: 2,
            }}
          >
            {t("changePassword.requirements")}
          </Text>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            {hasMinLength ? (
              <CheckCircle2 size={16} color={colors.success} />
            ) : (
              <XCircle size={16} color={colors.gray[300]} />
            )}
            <Text
              style={{
                fontSize: 14,
                color: hasMinLength ? colors.success : colors.gray[500],
              }}
            >
              {t("changePassword.minChars")}
            </Text>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            {passwordsMatch ? (
              <CheckCircle2 size={16} color={colors.success} />
            ) : (
              <XCircle size={16} color={colors.gray[300]} />
            )}
            <Text
              style={{
                fontSize: 14,
                color: passwordsMatch ? colors.success : colors.gray[500],
              }}
            >
              {t("changePassword.passwordsMatch")}
            </Text>
          </View>
        </View>

        {/* Save button */}
        <Pressable
          onPress={handleSave}
          disabled={!canSave || isSaving}
          style={({ pressed }) => ({
            borderRadius: 14,
            paddingVertical: 16,
            alignItems: "center",
            backgroundColor: !canSave || isSaving ? colors.gray[300] : pressed ? colors.primaryDark : colors.primary,
          })}
        >
          {isSaving ? (
            <ActivityIndicator color="#ffffff" size="small" />
          ) : (
            <Text style={{ color: "#ffffff", fontSize: 16, fontWeight: "600" }}>
              {t("changePassword.save")}
            </Text>
          )}
        </Pressable>
      </ScrollView>
    </ScreenWrapper>
  )
}
