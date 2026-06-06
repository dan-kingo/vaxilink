import { useRef, useState } from "react"
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native"
import type { ScrollView as ScrollViewType } from "react-native"
import { zodResolver } from "@hookform/resolvers/zod"
import { router } from "expo-router"
import { Check, Eye, EyeOff } from "lucide-react-native"
import { Controller, useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { ScreenWrapper } from "@/components/layout"
import { useLogin } from "@/hooks/useAuth"
import { defaultLanguage, resources, supportedLanguages, type SupportedLanguage } from "@/locales"
import { loginSchema, type LoginForm } from "@/schemas/auth"

const logo = require("../../assets/svgs/vaxilink logo.png")
type AuthCopyKey = keyof typeof resources.en.translation.auth

export default function LoginScreen() {
  const { i18n, t } = useTranslation()
  const scrollRef = useRef<ScrollViewType>(null)
  const login = useLogin()
  const [rememberMe, setRememberMe] = useState(true)
  const [passwordVisible, setPasswordVisible] = useState(false)

  const language = supportedLanguages.includes(i18n.language as SupportedLanguage)
    ? (i18n.language as SupportedLanguage)
    : defaultLanguage
  const fallbackAuthCopy = resources[language].translation.auth

  const authText = (key: AuthCopyKey) => {
    const translationKey = `auth.${key}`
    const translated = t(translationKey, { defaultValue: fallbackAuthCopy[key] })
    return translated === translationKey ? fallbackAuthCopy[key] : translated
  }

  const scrollFormIntoView = () => {
    setTimeout(() => {
      scrollRef.current?.scrollTo({ y: 170, animated: true })
    }, 120)
  }

  const {
    control,
    formState: { errors },
    handleSubmit,
  } = useForm<LoginForm>({
    defaultValues: {
      email: "",
      password: "",
    },
    resolver: zodResolver(loginSchema),
  })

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

  return (
    <ScreenWrapper withSafeArea={false}>
      <KeyboardAvoidingView
        className="flex-1 bg-[#F7FAFD]"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 12 : 0}
      >
        <ScrollView
          ref={scrollRef}
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingBottom: 160 }}
        >
          <View className="flex-1 justify-center pt-12">
            <View className="items-center">
              <Image source={logo} style={{ width: 132, height: 45 }} resizeMode="contain" />
              <Text
                className="mt-12 text-center font-bold text-[#071426]"
                style={{ fontSize: 34, lineHeight: 41 }}
              >
                {authText("welcomeBack")}
              </Text>
              <Text
                className="mt-3 max-w-[320px] text-center text-[#111827]"
                style={{ fontSize: 18, lineHeight: 26 }}
              >
                {authText("loginSubtitle")}
              </Text>
            </View>

            <View
              className="mt-9 rounded-[28px] bg-white px-6 py-7 shadow-2xl"
              style={{
                shadowColor: "#94a3b8",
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
                        className="text-base text-[#071426]"
                        keyboardType="email-address"
                        onBlur={onBlur}
                        onChangeText={onChange}
                        onFocus={scrollFormIntoView}
                        placeholder={authText("emailPlaceholder")}
                        placeholderTextColor="#111827"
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
                        className="flex-1 text-base text-[#071426]"
                        onBlur={onBlur}
                        onChangeText={onChange}
                        onFocus={scrollFormIntoView}
                        placeholder={authText("passwordPlaceholder")}
                        placeholderTextColor="#111827"
                        returnKeyType="done"
                        secureTextEntry={!passwordVisible}
                        textContentType={passwordVisible ? "none" : "password"}
                        value={value}
                      />
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={
                          passwordVisible ? authText("hidePassword") : authText("showPassword")
                        }
                        onPress={() => setPasswordVisible((visible) => !visible)}
                        className="p-2"
                        hitSlop={8}
                      >
                        {passwordVisible ? (
                          <EyeOff size={22} color="#6b7280" />
                        ) : (
                          <Eye size={22} color="#6b7280" />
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
                      rememberMe ? "border-[#24A86B] bg-[#24A86B]" : "border-[#24A86B] bg-white"
                    }`}
                  >
                    {rememberMe && <Check size={15} color="#ffffff" strokeWidth={3} />}
                  </View>
                  <Text className="text-sm text-[#111827]">{authText("rememberMe")}</Text>
                </Pressable>

                <Pressable onPress={() => router.push("/(auth)/forgot-password")}>
                  <Text className="text-sm text-[#2D7FBE]">{authText("forgotPassword")}</Text>
                </Pressable>
              </View>

              <Pressable
                accessibilityRole="button"
                disabled={login.isPending}
                onPress={handleSubmit(handleLogin)}
                className="mt-8 h-14 items-center justify-center rounded-full bg-[#2588EB]"
                style={({ pressed }) => [{ opacity: pressed || login.isPending ? 0.78 : 1 }]}
              >
                <Text className="text-lg font-semibold text-white">
                  {login.isPending ? authText("loggingIn") : authText("login")}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => router.push("/(auth)/register")}
                className="mt-6 items-center"
              >
                <Text className="text-lg font-medium text-[#2D7FBE]">
                  {authText("createAccount")}
                </Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  )
}
