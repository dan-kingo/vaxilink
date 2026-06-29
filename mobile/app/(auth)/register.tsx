import { useState } from "react"
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native"
import { zodResolver } from "@hookform/resolvers/zod"
import { router } from "expo-router"
import { Check, Eye, EyeOff } from "lucide-react-native"
import { Controller, useForm } from "react-hook-form"
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view"
import { useTranslation } from "react-i18next"
import { ScreenWrapper } from "@/components/layout"
import { useBottomSpacing } from "@/hooks/useBottomSpacing"
import { AreaSelector } from "@/components/AreaSelector"
import { useRegister } from "@/hooks/useAuth"
import { colors } from "@/constants/theme"
import { useLocationStore } from "@/store/locationStore"
import { defaultLanguage, resources, supportedLanguages, type SupportedLanguage } from "@/locales"
import { registerSchema, type RegisterForm } from "@/schemas/auth"
import type { LocationSelection } from "@/types/location"

const logo = require("../../assets/svgs/vaxilink logo.png")
type AuthCopyKey = keyof typeof resources.en.translation.auth

const STEPS = [
  { key: "account", labelKey: "registerStepAccount" as AuthCopyKey },
  { key: "profile", labelKey: "registerStepProfile" as AuthCopyKey },
  { key: "location", labelKey: "registerStepLocation" as AuthCopyKey },
  { key: "review", labelKey: "registerStepReview" as AuthCopyKey },
] as const

const ROLES: { value: Extract<RegisterForm["role"], "caregiver" | "hew">; labelKey: AuthCopyKey }[] = [
  { value: "caregiver", labelKey: "roleCaregiver" },
  { value: "hew", labelKey: "roleHew" },
]

const ACCOUNT_FIELDS: (keyof RegisterForm)[] = ["email", "password", "confirmPassword"]
const PROFILE_FIELDS: (keyof RegisterForm)[] = ["fullName", "role"]
const HEW_FIELDS: (keyof RegisterForm)[] = ["employeeCode", "supervisorName"]
const LOCATION_FIELDS: (keyof RegisterForm)[] = ["regionId", "zoneId", "woredaId", "kebeleId"]

export default function RegisterScreen() {
  const { i18n, t } = useTranslation()
  const { bottomInset } = useBottomSpacing()
  const register = useRegister()
  const [step, setStep] = useState(0)
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false)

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
    trigger,
    watch,
    setValue,
  } = useForm<RegisterForm>({
    defaultValues: {
      email: "",
      password: "",
      confirmPassword: "",
      fullName: "",
      role: "caregiver",
      phone: "",
      regionId: "",
      zoneId: "",
      woredaId: "",
      kebeleId: "",
      employeeCode: "",
      supervisorName: "",
    },
    resolver: zodResolver(registerSchema),
  })

  const selectedRole = watch("role")
  const showHewFields = selectedRole === "hew"

  const stepLabels = STEPS.map((s) => authText(s.labelKey))

  async function handleNext() {
    let fieldsToValidate: (keyof RegisterForm)[] = []

    if (step === 0) fieldsToValidate = ACCOUNT_FIELDS
    else if (step === 1) {
      fieldsToValidate = [...PROFILE_FIELDS]
      if (showHewFields) fieldsToValidate.push(...HEW_FIELDS)
    } else if (step === 2) {
      fieldsToValidate = LOCATION_FIELDS
    }

    const valid = await trigger(fieldsToValidate)
    if (valid) setStep((s) => Math.min(s + 1, STEPS.length - 1))
  }

  function handleBack() {
    setStep((s) => Math.max(s - 1, 0))
  }

  const onSubmit = (data: RegisterForm) => {
    register.mutate(data, {
      onSuccess: (response) => {
        if (response.data.success) {
          router.replace("/(auth)/login")
        }
      },
    })
  }

  const regionName = useLocationStore((s) => s.regions.find((r) => r.id === watch("regionId"))?.name)
  const zoneName = ((id: string) => {
    const zones = Object.values(useLocationStore.getState().zonesByRegion).flat()
    return zones.find((z) => z.id === id)?.name
  })(watch("zoneId"))
  const woredaName = ((id: string) => {
    const woredas = Object.values(useLocationStore.getState().woredasByZone).flat()
    return woredas.find((w) => w.id === id)?.name
  })(watch("woredaId"))
  const kebeleName = ((id: string) => {
    const kebeles = Object.values(useLocationStore.getState().kebelesByWoreda).flat()
    return kebeles.find((k) => k.id === id)?.name
  })(watch("kebeleId"))

  return (
    <ScreenWrapper withSafeArea={false}>
      <KeyboardAwareScrollView
        className="flex-1 bg-surface"
        contentContainerStyle={{ flexGrow: 1 }}
        extraScrollHeight={32}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        enableOnAndroid
      >
        {/* Header */}
        <View className="px-6 pt-12">
          <Image source={logo} style={{ width: 100, height: 34 }} resizeMode="contain" />
          <Text
            className="mt-6 text-center font-bold text-heading"
            style={{ fontSize: 28, lineHeight: 34 }}
          >
            {authText("createAccount")}
          </Text>
        </View>

        {/* Step indicator */}
        <View className="mt-6 flex-row items-center justify-center gap-1 px-8">
          {STEPS.map((_, i) => (
            <View key={i} className="flex-row items-center">
              <View
                className={`h-8 w-8 items-center justify-center rounded-full ${
                    i < step
                    ? "bg-success"
                    : i === step
                      ? "bg-primary"
                      : "border-2 border-gray-300 bg-white"
                }`}
              >
                {i < step ? (
                  <Check size={16} color={colors.white} strokeWidth={3} />
                ) : (
                  <Text
                    className={`text-sm font-semibold ${
                      i === step ? "text-white" : "text-gray-400"
                    }`}
                  >
                    {i + 1}
                  </Text>
                )}
              </View>
              {i < STEPS.length - 1 && (
                <View
                  className={`mx-1 h-0.5 w-10 rounded-full sm:w-14 ${
                    i < step ? "bg-success" : "bg-gray-300"
                  }`}
                />
              )}
            </View>
          ))}
        </View>

        {/* Step labels */}
        <View className="mt-2 flex-row justify-center gap-2 px-6">
          {STEPS.map((_, i) => (
            <Text
              key={i}
              className={`text-[10px] leading-3 ${
                i === step ? "font-semibold text-primary" : "text-gray-400"
              }`}
              style={{ width: 56, textAlign: "center" }}
              numberOfLines={2}
            >
              {stepLabels[i]}
            </Text>
          ))}
        </View>

        {/* Step content */}
        <View className="flex-1 px-6 pt-8">
          {/* Step 0: Account */}
          {step === 0 && (
            <View className="gap-5">
              <Controller
                control={control}
                name="email"
                render={({ field: { onBlur, onChange, value } }) => (
                  <View>
                    <Text className="mb-1.5 text-sm font-medium text-gray-700">
                      {authText("email")}
                    </Text>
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
                        placeholderTextColor={colors.placeholder}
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
                  <View>
                    <Text className="mb-1.5 text-sm font-medium text-gray-700">
                      {authText("password")}
                    </Text>
                    <View
                      className={`h-14 flex-row items-center rounded-2xl border bg-white px-4 ${
                        errors.password ? "border-red-300" : "border-gray-300"
                      }`}
                    >
                      <TextInput
                        autoCapitalize="none"
                        autoCorrect={false}
                        className="flex-1 text-base text-heading"
                        onBlur={onBlur}
                        onChangeText={onChange}
                        placeholder={authText("passwordPlaceholder")}
                        placeholderTextColor={colors.placeholder}
                        returnKeyType="next"
                        secureTextEntry={!passwordVisible}
                        textContentType="newPassword"
                        value={value}
                      />
                      <Pressable
                        onPress={() => setPasswordVisible((v) => !v)}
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

              <Controller
                control={control}
                name="confirmPassword"
                render={({ field: { onBlur, onChange, value } }) => (
                  <View>
                    <Text className="mb-1.5 text-sm font-medium text-gray-700">
                      {authText("confirmPassword")}
                    </Text>
                    <View
                      className={`h-14 flex-row items-center rounded-2xl border bg-white px-4 ${
                        errors.confirmPassword ? "border-red-300" : "border-gray-300"
                      }`}
                    >
                      <TextInput
                        autoCapitalize="none"
                        autoCorrect={false}
                        className="flex-1 text-base text-heading"
                        onBlur={onBlur}
                        onChangeText={onChange}
                        placeholder={authText("confirmPasswordPlaceholder")}
                        placeholderTextColor={colors.placeholder}
                        returnKeyType="done"
                        secureTextEntry={!confirmPasswordVisible}
                        textContentType="newPassword"
                        value={value}
                      />
                      <Pressable
                        onPress={() => setConfirmPasswordVisible((v) => !v)}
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
                      <Text className="mt-1.5 text-sm text-red-500">
                        {errors.confirmPassword.message}
                      </Text>
                    )}
                  </View>
                )}
              />
            </View>
          )}

          {/* Step 1: Profile + Role */}
          {step === 1 && (
            <View className="gap-5">
              <Controller
                control={control}
                name="fullName"
                render={({ field: { onBlur, onChange, value } }) => (
                  <View>
                    <Text className="mb-1.5 text-sm font-medium text-gray-700">
                      {authText("fullName")}
                    </Text>
                    <View
                      className={`h-14 justify-center rounded-2xl border bg-white px-4 ${
                        errors.fullName ? "border-red-300" : "border-gray-300"
                      }`}
                    >
                      <TextInput
                        autoCapitalize="words"
                        autoCorrect={false}
                        className="text-base text-heading"
                        onBlur={onBlur}
                        onChangeText={onChange}
                        placeholder={authText("fullNamePlaceholder")}
                        placeholderTextColor={colors.placeholder}
                        returnKeyType="next"
                        value={value}
                      />
                    </View>
                    {errors.fullName && (
                      <Text className="mt-1.5 text-sm text-red-500">
                        {errors.fullName.message}
                      </Text>
                    )}
                  </View>
                )}
              />

              <Controller
                control={control}
                name="phone"
                render={({ field: { onBlur, onChange, value } }) => (
                  <View>
                    <Text className="mb-1.5 text-sm font-medium text-gray-700">
                      {authText("phone")}
                    </Text>
                    <View className="h-14 justify-center rounded-2xl border border-gray-300 bg-white px-4">
                      <TextInput
                        autoCapitalize="none"
                        autoCorrect={false}
                        className="text-base text-heading"
                        keyboardType="phone-pad"
                        onBlur={onBlur}
                        onChangeText={onChange}
                        placeholder={authText("phonePlaceholder")}
                        placeholderTextColor={colors.placeholder}
                        returnKeyType="next"
                        textContentType="telephoneNumber"
                        value={value ?? ""}
                      />
                    </View>
                  </View>
                )}
              />

              {/* Role selector */}
              <View>
                <Text className="mb-3 text-sm font-medium text-gray-700">
                  {authText("role")}
                </Text>
                <View className="flex-row gap-3">
                  {ROLES.map((r) => (
                    <Pressable
                      key={r.value}
                      onPress={() => setValue("role", r.value, { shouldValidate: true })}
                      className={`flex-1 items-center rounded-2xl border-2 py-4 ${
                        selectedRole === r.value
                          ? "border-primary bg-primary-light"
                          : "border-gray-200 bg-white"
                      }`}
                    >
                      <Text
                        className={`text-sm font-semibold ${
                          selectedRole === r.value ? "text-primary" : "text-gray-600"
                        }`}
                      >
                        {authText(r.labelKey)}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                {errors.role && (
                  <Text className="mt-1.5 text-sm text-red-500">{errors.role.message}</Text>
                )}
              </View>

              {/* HEW-specific fields */}
              {showHewFields && (
                <View className="mt-2 gap-5 rounded-2xl border border-blue-100 bg-blue-50/50 p-4">
                  <Text className="text-xs font-semibold uppercase tracking-wide text-primary">
                    {authText("hewInfo")}
                  </Text>

                  <Controller
                    control={control}
                    name="employeeCode"
                    render={({ field: { onBlur, onChange, value } }) => (
                      <View>
                        <Text className="mb-1.5 text-sm font-medium text-gray-700">
                          {authText("employeeCode")}
                          <Text className="text-red-500"> *</Text>
                        </Text>
                        <View
                          className={`h-14 justify-center rounded-2xl border bg-white px-4 ${
                            errors.employeeCode ? "border-red-300" : "border-gray-300"
                          }`}
                        >
                          <TextInput
                            autoCapitalize="characters"
                            autoCorrect={false}
                            className="text-base text-heading"
                            onBlur={onBlur}
                            onChangeText={onChange}
                            placeholder={authText("employeeCodePlaceholder")}
                            placeholderTextColor={colors.placeholder}
                            returnKeyType="next"
                            value={value ?? ""}
                          />
                        </View>
                        {errors.employeeCode && (
                          <Text className="mt-1.5 text-sm text-red-500">
                            {errors.employeeCode.message}
                          </Text>
                        )}
                      </View>
                    )}
                  />

                  <Controller
                    control={control}
                    name="supervisorName"
                    render={({ field: { onBlur, onChange, value } }) => (
                      <View>
                        <Text className="mb-1.5 text-sm font-medium text-gray-700">
                          {authText("supervisorName")}
                        </Text>
                        <View className="h-14 justify-center rounded-2xl border border-gray-300 bg-white px-4">
                          <TextInput
                            autoCapitalize="words"
                            autoCorrect={false}
                            className="text-base text-heading"
                            onBlur={onBlur}
                            onChangeText={onChange}
                            placeholder={authText("supervisorNamePlaceholder")}
                            placeholderTextColor={colors.placeholder}
                            returnKeyType="done"
                            value={value ?? ""}
                          />
                        </View>
                      </View>
                    )}
                  />
                </View>
              )}
            </View>
          )}

          {/* Step 2: Location */}
          {step === 2 && (
            <View>
              <Text className="mb-1 text-base font-semibold text-gray-900">
                {authText("locationTitle")}
              </Text>
              <Text className="mb-5 text-sm text-gray-500">{authText("locationSubtitle")}</Text>
              <AreaSelector
                selection={{
                  regionId: watch("regionId") || null,
                  zoneId: watch("zoneId") || null,
                  woredaId: watch("woredaId") || null,
                  kebeleId: watch("kebeleId") || null,
                }}
                onChange={(sel: LocationSelection) => {
                  setValue("regionId", sel.regionId ?? "", { shouldValidate: true })
                  setValue("zoneId", sel.zoneId ?? "", { shouldValidate: true })
                  setValue("woredaId", sel.woredaId ?? "", { shouldValidate: true })
                  setValue("kebeleId", sel.kebeleId ?? "", { shouldValidate: true })
                }}
              />
              {errors.regionId && (
                <Text className="mt-2 text-sm text-red-500">{errors.regionId.message}</Text>
              )}
            </View>
          )}

          {/* Step 3: Review */}
          {step === 3 && (
            <ScrollView showsVerticalScrollIndicator={false} nestedScrollEnabled>
              <Text className="mb-1 text-base font-semibold text-gray-900">
                {authText("reviewTitle")}
              </Text>
              <Text className="mb-5 text-sm text-gray-500">{authText("reviewSubtitle")}</Text>

              <View className="gap-4">
                <ReviewSection title={authText("sectionAccount")}>
                  <ReviewRow label={authText("email")} value={watch("email")} />
                  <ReviewRow label={authText("password")} value="••••••••" />
                </ReviewSection>

                <ReviewSection title={authText("sectionProfile")}>
                  <ReviewRow label={authText("fullName")} value={watch("fullName")} />
                  <ReviewRow label={authText("phone")} value={watch("phone") || "—"} />
                  <ReviewRow
                    label={authText("role")}
                    value={authText(
                      watch("role") === "caregiver" ? "roleCaregiver" : "roleHew",
                    )}
                  />
                  {showHewFields && (
                    <>
                      <ReviewRow
                        label={authText("employeeCode")}
                        value={watch("employeeCode") || "—"}
                      />
                      <ReviewRow
                        label={authText("supervisorName")}
                        value={watch("supervisorName") || "—"}
                      />
                    </>
                  )}
                </ReviewSection>

                <ReviewSection title={authText("sectionLocation")}>
                  <ReviewRow label={authText("regionLabel")} value={regionName || watch("regionId")} />
                  <ReviewRow label={authText("zoneLabel")} value={zoneName || watch("zoneId")} />
                  <ReviewRow label={authText("woredaLabel")} value={woredaName || watch("woredaId")} />
                  <ReviewRow label={authText("kebeleLabel")} value={kebeleName || watch("kebeleId")} />
                </ReviewSection>
              </View>
            </ScrollView>
          )}
        </View>

        {/* Navigation */}
        <View className="flex-row gap-4 px-6 pt-6" style={{ paddingBottom: bottomInset + 16 }}>
          {step > 0 && (
            <Pressable
              onPress={handleBack}
              className="h-14 flex-1 items-center justify-center rounded-full border-2 border-gray-300 bg-white"
              disabled={register.isPending}
            >
              <Text className="text-base font-semibold text-gray-700">{authText("back")}</Text>
            </Pressable>
          )}
          {step < STEPS.length - 1 ? (
            <Pressable
              onPress={handleNext}
              className="h-14 flex-1 items-center justify-center rounded-full bg-primary"
            >
              <Text className="text-base font-semibold text-white">{authText("next")}</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={handleSubmit(onSubmit)}
              disabled={register.isPending}
              className={`h-14 flex-1 items-center justify-center rounded-full bg-primary ${
                register.isPending ? "opacity-60" : ""
              }`}
            >
              {register.isPending ? (
                <ActivityIndicator color={colors.white} size="small" />
              ) : (
                <Text className="text-base font-semibold text-white">{authText("submit")}</Text>
              )}
            </Pressable>
          )}
        </View>
      </KeyboardAwareScrollView>
    </ScreenWrapper>
  )
}

function ReviewSection({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <View className="rounded-2xl border border-gray-200 bg-white p-4">
      <Text className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
        {title}
      </Text>
      {children}
    </View>
  )
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-center justify-between py-1.5">
      <Text className="text-sm text-gray-500">{label}</Text>
      <Text className="max-w-[55%] text-right text-sm font-medium text-gray-900" numberOfLines={1}>
        {value}
      </Text>
    </View>
  )
}
