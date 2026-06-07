import { View, Text, Pressable, ActivityIndicator } from "react-native"
import { useTranslation } from "react-i18next"
import { LogOut } from "lucide-react-native"
import { ScreenWrapper, Container } from "@/components/layout"
import { NotificationBell } from "@/components/NotificationBell"
import { useAuthStore } from "@/store/authStore"
import { useLogout } from "@/hooks/useAuth"
import { useProfile } from "@/hooks/useProfile"
import { ShimmerProfileCard } from "@/components/Shimmer"
import { colors } from "@/constants/theme"

export default function HomeScreen() {
  const { t } = useTranslation()
  const profile = useAuthStore((s) => s.profile)
  const logout = useLogout()
  const { isFetching } = useProfile()

  return (
    <ScreenWrapper>
      <NotificationBell />
      <Container>
        <View className="flex-1 items-center justify-center gap-4">
          <Text className="text-2xl font-semibold text-gray-800">{t("main.dashboard")}</Text>
          <Text className="text-sm text-gray-400">{t("main.welcome")}</Text>

          {isFetching && !profile && <ShimmerProfileCard />}

          {profile && (
            <View className="mt-4 items-center gap-1 rounded-xl bg-gray-50 px-6 py-4">
              <Text className="text-base font-medium text-gray-700">{profile.full_name}</Text>
              <Text className="text-sm capitalize text-gray-500">{profile.role}</Text>
              <Text className="text-xs text-gray-400">{profile.phone ?? t("main.noPhone")}</Text>
            </View>
          )}

          <Pressable
            onPress={() => logout.mutate()}
            disabled={logout.isPending}
            className="mt-6 flex-row items-center justify-center gap-2 rounded-xl bg-red-50 px-8 py-3 border border-red-100"
            style={({ pressed }) => [{ opacity: pressed || logout.isPending ? 0.78 : 1 }]}
          >
            {logout.isPending ? (
              <ActivityIndicator color={colors.danger} size="small" />
            ) : (
              <LogOut size={20} color={colors.danger} />
            )}
            <Text className="font-semibold text-red-500">
              {logout.isPending ? t("main.loggingOut") : t("main.logout")}
            </Text>
          </Pressable>
        </View>
      </Container>
    </ScreenWrapper>
  )
}
