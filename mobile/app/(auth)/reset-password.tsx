import { useState } from "react"
import { ActivityIndicator, Image, Pressable, Text, TextInput, View } from "react-native"
import { zodResolver } from "@hookform/resolvers/zod"
import { router, useLocalSearchParams } from "expo-router"
import { Controller, useForm } from "react-hook-form"
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view"
import { useTranslation } from "react-i18next"
import { ArrowLeft, Eye, EyeOff } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { colors } from "@/constants/theme"
import { defaultLanguage, resources, supportedLanguages, type SupportedLanguage } from "@/locales"
import { resetPasswordSchema, type ResetPasswordForm } from "@/schemas/auth"
import { useResetPassword } from "@/hooks/useAuth"

type AuthCopyKey = keyof typeof resources.en.translation.auth

export default function ResetPasswordScreen() {
  const { i18n, t } = useTranslation()
  const resetPassword = useResetPassword()
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false)

  // The recovery token arrives on the deep link that opened this screen
  // (e.g. vaxilink://reset-password?access_token=...). Supabase also uses
  // `token`/`token_hash` in some flows — accept whichever is present.
  const params = useLocalSearchParams<{
    access_token?: string
    token?: string
    token_hash?: string
  }>()
  const accessToken = params.access_token ?? params.token ?? params.token_hash ?? ""
  const tokenMissing = accessToken.length === 0

  const language = supportedLanguages.includes(i18n.language as SupportedLanguage)
    ? (i18n.language as SupportedLanguage)
    : defaultLanguage
  const fallbackAuthCopy = resources[language].translation.auth

  const authText = (key: AuthCopyKey) => {
    const translationKey = `auth.${key}`
    const translated = t(translationKey, { defaultValue: fallbackAuthCopy[key] })
    return translated === translationKey ? fallbackAuthCopy[key] : translated
  }

  const {
    control,
    formState: { errors },
    handleSubmit,
  } = useForm<ResetPasswordForm>({
    defaultValues: { newPassword: "", confirmPassword: "", accessToken },
    resolver: zodResolver(resetPasswordSchema),
  })

  const handleResetPassword = (data: ResetPasswordForm) => {
    // Always send the token from the live deep link, not a stale form default.
    resetPassword.mutate({ ...data, accessToken }, {
      onSuccess: (response) => {
        if (response.data.success) {
          router.replace("/(auth)/login")
        }
      },
    })
  }

  return (
    <ScreenWrapper withSafeArea={true}>
      <KeyboardAwareScrollView
        className="flex-1 bg-surface"
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        enableOnAndroid
      >
        <View className="mb-4 mt-2">
          <Pressable onPress={() => router.back()} className="h-10 w-10 items-center justify-center rounded-full bg-gray-100">
            <ArrowLeft size={24} color={colors.heading} />
          </Pressable>
        </View>

        <View className="flex-1 justify-center pt-2">
          <View className="items-center">
            <Text className="mt-8 text-center font-bold text-heading" style={{ fontSize: 32, lineHeight: 40 }}>
              {authText("resetPasswordTitle")}
            </Text>
            
            <Text className="mt-3 max-w-[300px] text-center text-body" style={{ fontSize: 16, lineHeight: 24 }}>
              {authText("resetPasswordSubtitle")}
            </Text>
          </View>

          <View
            className="mt-10 w-full rounded-[28px] bg-white px-6 py-7 shadow-2xl"
            style={{
              shadowColor: colors.gray[400],
              shadowOffset: { width: 0, height: 12 },
              shadowOpacity: 0.14,
              shadowRadius: 20,
              elevation: 9,
            }}
          >
            <Controller
              control={control}
              name="newPassword"
              render={({ field: { onBlur, onChange, value } }) => (
                <View>
                  <View
                    className={`h-14 flex-row items-center rounded-2xl border bg-white px-4 ${
                      errors.newPassword ? "border-red-300" : "border-gray-300"
                    }`}
                  >
                    <TextInput
                      key={passwordVisible ? "password-visible" : "password-hidden"}
                      autoCapitalize="none"
                      autoCorrect={false}
                      className="flex-1 text-base text-heading"
                      onBlur={onBlur}
                      onChangeText={onChange}
                      placeholder={authText("newPasswordPlaceholder")}
                      placeholderTextColor={colors.body}
                      returnKeyType="next"
                      secureTextEntry={!passwordVisible}
                      textContentType={passwordVisible ? "none" : "password"}
                      value={value}
                    />
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setPasswordVisible((visible) => !visible)}
                      className="p-2"
                      hitSlop={8}
                    >
                      {passwordVisible ? (
                        <EyeOff size={22} color={colors.icon} />
                      ) : (
                        <Eye size={22} color={colors.icon} />
                      )}
                    </Pressable>
                  </View>
                  {errors.newPassword && (
                    <Text className="mt-1.5 text-sm text-red-500">{errors.newPassword.message}</Text>
                  )}
                </View>
              )}
            />

            <Controller
              control={control}
              name="confirmPassword"
              render={({ field: { onBlur, onChange, value } }) => (
                <View className="mt-4">
                  <View
                    className={`h-14 flex-row items-center rounded-2xl border bg-white px-4 ${
                      errors.confirmPassword ? "border-red-300" : "border-gray-300"
                    }`}
                  >
                    <TextInput
                      key={confirmPasswordVisible ? "confirm-visible" : "confirm-hidden"}
                      autoCapitalize="none"
                      autoCorrect={false}
                      className="flex-1 text-base text-heading"
                      onBlur={onBlur}
                      onChangeText={onChange}
                      placeholder={authText("confirmPasswordPlaceholder")}
                      placeholderTextColor={colors.body}
                      returnKeyType="done"
                      secureTextEntry={!confirmPasswordVisible}
                      textContentType={confirmPasswordVisible ? "none" : "password"}
                      value={value}
                    />
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setConfirmPasswordVisible((visible) => !visible)}
                      className="p-2"
                      hitSlop={8}
                    >
                      {confirmPasswordVisible ? (
                        <EyeOff size={22} color={colors.icon} />
                      ) : (
                        <Eye size={22} color={colors.icon} />
                      )}
                    </Pressable>
                  </View>
                  {errors.confirmPassword && (
                    <Text className="mt-1.5 text-sm text-red-500">{errors.confirmPassword.message}</Text>
                  )}
                </View>
              )}
            />

            {tokenMissing && (
              <Text className="mt-4 text-center text-sm text-red-500">
                {t("auth.resetPasswordMissingToken", {
                  defaultValue:
                    "This reset link is invalid or has expired. Please request a new one.",
                })}
              </Text>
            )}

            <Pressable
              accessibilityRole="button"
              disabled={resetPassword.isPending || tokenMissing}
              onPress={handleSubmit(handleResetPassword)}
              className="mt-8 h-14 flex-row items-center justify-center rounded-full bg-primary opacity-100"
              style={({ pressed }) => [
                { opacity: pressed || resetPassword.isPending || tokenMissing ? 0.78 : 1 },
              ]}
            >
              {resetPassword.isPending ? (
                <ActivityIndicator color={colors.white} size="small" />
              ) : (
                <Text className="text-lg font-semibold text-white">{authText("savePassword")}</Text>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAwareScrollView>
    </ScreenWrapper>
  )
}
