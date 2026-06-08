import { View, Text } from "react-native"
import { useTranslation } from "react-i18next"
import { Calendar } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { CaregiverHeader } from "@/components/CaregiverHeader"
import { colors } from "@/constants/theme"

export default function ScheduleScreen() {
  const { t } = useTranslation()

  return (
    <ScreenWrapper withSafeArea={false}>
      <CaregiverHeader />
      <View className="flex-1 items-center justify-center" style={{ paddingHorizontal: 20 }}>
        <Calendar size={48} color={colors.gray[300]} />
        <Text style={{ fontSize: 18, fontWeight: "700", color: colors.heading, marginTop: 16 }}>
          {t("caregiver.schedule")}
        </Text>
        <Text style={{ fontSize: 14, color: colors.gray[500], marginTop: 4, textAlign: "center" }}>
          {t("status.featureInProgress")}
        </Text>
      </View>
    </ScreenWrapper>
  )
}
