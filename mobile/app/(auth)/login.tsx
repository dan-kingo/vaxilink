import { useEffect, useState, useRef } from "react"
import { ActivityIndicator, Image, Pressable, Text, TextInput, View } from "react-native"
import * as LocalAuthentication from "expo-local-authentication"
import { zodResolver } from "@hookform/resolvers/zod"
import { router } from "expo-router"
import { Check, Eye, EyeOff } from "lucide-react-native"
import { Controller, useForm } from "react-hook-form"
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view"
import { useTranslation } from "react-i18next"
import { ScreenWrapper } from "@/components/layout"
import { useLogin } from "@/hooks/useAuth"
import { loadCredentials } from "@/services/sessionService"
import { useToast } from "@/components/ToastProvider"
import { colors } from "@/constants/theme"
import { defaultLanguage, resources, supportedLanguages, type SupportedLanguage } from "@/locales"
import { loginSchema, type LoginForm } from "@/schemas/auth"

const logo = require("../../assets/svgs/vaxilink logo.png")
type AuthCopyKey = keyof typeof resources.en.translation.auth

export default function LoginScreen() {
  const { i18n, t } = useTranslation()
  const login = useLogin()
  const { showToast } = useToast()
  const [rememberMe, setRememberMe] = useState(true)
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [biometricAvailable, setBiometricAvailable] = useState(false)
  const [biometricLoading, setBiometricLoading] = useState(false)
  const [storedCredentials, setStoredCredentials] = useState<{ email: string; password: string } | null>(null)
  const autoPrompted = useRef(false)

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
    reset,
  } = useForm<LoginForm>({
    defaultValues: { email: "", password: "" },
    resolver: zodResolver(loginSchema),
  })

  useEffect(() => {
    let mounted = true

    async function loadStoredCredentials() {
      const credentials = await loadCredentials()
      if (!mounted) return

      if (credentials) {
        setStoredCredentials(credentials)
        reset({ email: credentials.email, password: "" })
      }

      const hasBiometrics = await LocalAuthentication.hasHardwareAsync()
      const isEnrolled = await LocalAuthentication.isEnrolledAsync()
      if (!mounted) return

      setBiometricAvailable(Boolean(credentials && hasBiometrics && isEnrolled))
    }

    loadStoredCredentials()

    return () => {
      mounted = false
    }
  }, [reset])

  const handleLogin = (data: LoginForm) => {
    login.mutate(
      { ...data, rememberMe },
      {
        onSuccess: (response) => {
          if (response.data.success) {
            router.replace("/(main)")
          }
        },
      },
    )
  }

  useEffect(() => {
    if (biometricAvailable && !autoPrompted.current && storedCredentials) {
      autoPrompted.current = true
      setTimeout(() => {
        handleBiometricLogin()
      }, 500)
    }
  }, [biometricAvailable, storedCredentials])

  const handleBiometricLogin = async () => {
    if (!storedCredentials) {
      showToast({ title: authText("loginFailed"), type: "error" })
      return
    }

    setBiometricLoading(true)
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: authText("biometricPrompt"),
      fallbackLabel: authText("biometricFallback"),
      cancelLabel: t("common.cancel", { defaultValue: "Cancel" }),
    })
    setBiometricLoading(false)

    if (!result.success) {
      if (result.error !== "user_cancel" && result.error !== "system_cancel") {
        showToast({ title: authText("biometricFailed"), type: "error" })
      }
      return
    }

    login.mutate(
      { email: storedCredentials.email, password: storedCredentials.password, rememberMe: true },
      {
        onSuccess: (response) => {
          if (response.data.success) {
            router.replace("/(main)")
          }
        },
      },
    )
  }

  return (
    <ScreenWrapper withSafeArea={false}>
      <KeyboardAwareScrollView
        className="flex-1 bg-surface"
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24 }}
        extraScrollHeight={32}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        enableOnAndroid
      >
        <View className="flex-1 justify-center pt-12">
          <View className="items-center">
            <Image source={logo} style={{ width: 132, height: 45 }} resizeMode="contain" />
            <Text
              className="mt-12 text-center font-bold text-heading"
              style={{ fontSize: 34, lineHeight: 41 }}
            >
              {authText("welcomeBack")}
            </Text>
            <Text
              className="mt-3 max-w-[320px] text-center text-body"
              style={{ fontSize: 18, lineHeight: 26 }}
            >
              {authText("loginSubtitle")}
            </Text>
          </View>

          <View
            className="mt-9 rounded-[28px] bg-white px-6 py-7 shadow-2xl"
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
                      returnKeyType="next"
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

            <Controller
              control={control}
              name="password"
              render={({ field: { onBlur, onChange, value } }) => (
                <View className="mt-4">
                  <View
                    className={`h-14 flex-row items-center rounded-2xl border bg-white px-4 ${
                      errors.password ? "border-red-300" : "border-gray-300"
                    }`}
                  >
                    <TextInput
                      key={passwordVisible ? "password-visible" : "password-hidden"}
                      autoCapitalize="none"
                      autoCorrect={false}
                      className="flex-1 text-base text-heading"
                      onBlur={onBlur}
                      onChangeText={onChange}
                      placeholder={authText("passwordPlaceholder")}
                       placeholderTextColor={colors.body}
                      returnKeyType="done"
                      secureTextEntry={!passwordVisible}
                      textContentType={passwordVisible ? "none" : "password"}
                      value={value}
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={passwordVisible ? authText("hidePassword") : authText("showPassword")}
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
                  {errors.password && (
                    <Text className="mt-1.5 text-sm text-red-500">{errors.password.message}</Text>
                  )}
                </View>
              )}
            />

            <View className="mt-5 flex-row items-center justify-between">
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel={authText("rememberMe")}
                accessibilityState={{ checked: rememberMe }}
                onPress={() => setRememberMe((checked) => !checked)}
                className="flex-row items-center gap-3"
              >
                <View
                  className={`h-6 w-6 items-center justify-center rounded-md border-2 ${
                    rememberMe ? "border-success bg-success" : "border-success bg-white"
                  }`}
                >
                  {rememberMe && <Check size={15} color={colors.white} strokeWidth={3} />}
                </View>
                <Text className="text-sm text-body">{authText("rememberMe")}</Text>
              </Pressable>

              <Pressable onPress={() => router.push("/(auth)/forgot-password")}>
                <Text className="text-sm text-link">{authText("forgotPassword")}</Text>
              </Pressable>
            </View>

            <Pressable
              accessibilityRole="button"
              disabled={login.isPending}
              onPress={handleSubmit(handleLogin)}
              className="mt-8 h-14 flex-row items-center justify-center rounded-full bg-primary opacity-100"
              style={({ pressed }) => [{ opacity: pressed || login.isPending ? 0.78 : 1 }]}
            >
              {login.isPending ? (
                <ActivityIndicator color={colors.white} size="small" />
              ) : (
                <Text className="text-lg font-semibold text-white">{authText("login")}</Text>
              )}
            </Pressable>

            {biometricAvailable && (
              <Pressable
                accessibilityRole="button"
                onPress={handleBiometricLogin}
                disabled={biometricLoading}
                className="mt-4 h-14 flex-row items-center justify-center rounded-full border border-primary bg-white"
                style={({ pressed }) => [{ opacity: pressed || biometricLoading ? 0.78 : 1 }]}
              >
                {biometricLoading ? (
                  <ActivityIndicator color={colors.primary} size="small" />
                ) : (
                  <Text className="text-lg font-semibold text-primary">{authText("useBiometric")}</Text>
                )}
              </Pressable>
            )}

            <Pressable
              onPress={() => router.push("/(auth)/register")}
              className="mt-6 items-center"
            >
              <Text className="text-lg font-medium text-link">{authText("createAccount")}</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAwareScrollView>
    </ScreenWrapper>
  )
}
