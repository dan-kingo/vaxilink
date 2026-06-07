import { useState } from "react"
import { ActivityIndicator, Image, Pressable, Text, TextInput, View } from "react-native"
import { zodResolver } from "@hookform/resolvers/zod"
import { router } from "expo-router"
import { Controller, useForm } from "react-hook-form"
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view"
import { useTranslation } from "react-i18next"
import { ArrowLeft } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { colors } from "@/constants/theme"
import { defaultLanguage, resources, supportedLanguages, type SupportedLanguage } from "@/locales"
import { forgotPasswordSchema, type ForgotPasswordForm } from "@/schemas/auth"
import { useForgotPassword } from "@/hooks/useAuth"

const fpImage = require("../../assets/svgs/forgot password.png")
type AuthCopyKey = keyof typeof resources.en.translation.auth

export default function ForgotPasswordScreen() {
  const { i18n, t } = useTranslation()
  const forgotPassword = useForgotPassword()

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
  } = useForm<ForgotPasswordForm>({
    defaultValues: { email: "" },
    resolver: zodResolver(forgotPasswordSchema),
  })

  const handleSendLink = (data: ForgotPasswordForm) => {
    forgotPassword.mutate(data, {
      onSuccess: (response) => {
        if (response.data.success) {
          router.push("/(auth)/reset-password")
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

        <View className="flex-1 items-center justify-center pt-4">
          <Image source={fpImage} style={{ width: 200, height: 200 }} resizeMode="contain" />
          
          <Text className="mt-8 text-center font-bold text-heading" style={{ fontSize: 32, lineHeight: 40 }}>
            {authText("forgotPasswordTitle")}
          </Text>
          
          <Text className="mt-3 max-w-[300px] text-center text-body" style={{ fontSize: 16, lineHeight: 24 }}>
            {authText("forgotPasswordSubtitle")}
          </Text>

          <View
            className="mt-8 w-full rounded-[28px] bg-white px-6 py-7 shadow-2xl"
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
              name="email"
              render={({ field: { onBlur, onChange, value } }) => (
                <View>
                  <View
                    className={`h-14 justify-center rounded-2xl border bg-white px-4 ${
                      errors.email ? "border-red-300" : "border-gray-300"
                    }`}
                  >
                    <TextInput
                      autoCapitalize="none"
                      autoComplete="email"
                      autoCorrect={false}
                      className="text-base text-heading"
                      keyboardType="email-address"
                      onBlur={onBlur}
                      onChangeText={onChange}
                      placeholder={authText("emailPlaceholder")}
                      placeholderTextColor={colors.body}
                      returnKeyType="done"
                      textContentType="emailAddress"
                      value={value}
                    />
                  </View>
                  {errors.email && (
                    <Text className="mt-1.5 text-sm text-red-500">{errors.email.message}</Text>
                  )}
                </View>
              )}
            />

            <Pressable
              accessibilityRole="button"
              disabled={forgotPassword.isPending}
              onPress={handleSubmit(handleSendLink)}
              className="mt-8 h-14 flex-row items-center justify-center rounded-full bg-primary opacity-100"
              style={({ pressed }) => [{ opacity: pressed || forgotPassword.isPending ? 0.78 : 1 }]}
            >
              {forgotPassword.isPending ? (
                <ActivityIndicator color={colors.white} size="small" />
              ) : (
                <Text className="text-lg font-semibold text-white">{authText("sendResetLink")}</Text>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAwareScrollView>
    </ScreenWrapper>
  )
}
