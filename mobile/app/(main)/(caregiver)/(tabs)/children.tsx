import { useMemo } from "react"
import { View, Text, Image, Pressable, FlatList, RefreshControl } from "react-native"
import { useTranslation } from "react-i18next"
import { router } from "expo-router"
import { Baby, Plus, ChevronRight, Calendar, Heart, Venus, Sparkles } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { CaregiverHeader } from "@/components/CaregiverHeader"
import { LoadingState } from "@/components/LoadingState"
import { ErrorState } from "@/components/ErrorState"
import { EmptyState } from "@/components/EmptyState"
import { Shimmer } from "@/components/Shimmer"
import { useChildren } from "@/hooks/useChildren"
import { useBottomSpacing } from "@/hooks/useBottomSpacing"
import { colors } from "@/constants/theme"
import type { Child } from "@/api/children"

function getAge(birthDate: string) {
  const dob = new Date(birthDate)
  const today = new Date()
  let months = (today.getFullYear() - dob.getFullYear()) * 12 + (today.getMonth() - dob.getMonth())
  if (today.getDate() < dob.getDate()) months -= 1

  if (months < 1) return "Newborn"
  if (months < 12) return `${months} month${months > 1 ? "s" : ""}`
  const years = Math.floor(months / 12)
  const remMonths = months % 12
  if (remMonths === 0) return `${years} year${years > 1 ? "s" : ""}`
  return `${years} yr ${remMonths} mo`
}

function GenderIcon({ sex }: { sex: string }) {
  if (sex === "female") return <Venus size={14} color="#E91E63" />
  if (sex === "male") return <Heart size={14} color={colors.primary} />
  return <Sparkles size={14} color={colors.gray[500]} />
}

function ChildShimmer() {
  return (
    <View
      style={{
        backgroundColor: "#ffffff",
        borderRadius: 18,
        borderWidth: 1,
        borderColor: colors.gray[200],
        padding: 16,
        marginBottom: 12,
        flexDirection: "row",
        alignItems: "center",
      }}
    >
      <Shimmer width={56} height={56} borderRadius={28} />
      <View style={{ flex: 1, marginLeft: 14, gap: 6 }}>
        <Shimmer width="55%" height={18} borderRadius={999} />
        <Shimmer width="35%" height={14} borderRadius={999} />
      </View>
      <Shimmer width={20} height={20} borderRadius={10} />
    </View>
  )
}

function ChildCard({ child }: { child: Child }) {
  const age = useMemo(() => getAge(child.date_of_birth), [child.date_of_birth])
  const initials = [child.first_name, child.last_name]
    .filter(Boolean)
    .map((n) => n!.charAt(0).toUpperCase())
    .join("")

  const avatarColors = ["#FEF3C7", "#DBEAFE", "#D1FAE5", "#FCE7F3", "#E0E7FF"]
  const colorIndex = child.first_name.charCodeAt(0) % avatarColors.length

  return (
    <Pressable
      onPress={() => router.push(`/(main)/(caregiver)/child-detail?id=${child.id}`)}
      style={({ pressed }) => ({
        backgroundColor: pressed ? "#F8FAFC" : "#ffffff",
        borderRadius: 18,
        borderWidth: 1,
        borderColor: colors.gray[200],
        padding: 16,
        marginBottom: 12,
        flexDirection: "row",
        alignItems: "center",
        shadowColor: "#0F172A",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
        elevation: 2,
      })}
    >
      {child.photo_url ? (
        <Image
          source={{ uri: child.photo_url }}
          style={{ width: 56, height: 56, borderRadius: 28 }}
        />
      ) : (
        <View
          style={{
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: avatarColors[colorIndex],
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 22, fontWeight: "700", color: colors.heading }}>
            {initials}
          </Text>
        </View>
      )}

      <View style={{ flex: 1, marginLeft: 14 }}>
        <Text
          style={{ fontSize: 16, fontWeight: "700", color: colors.heading }}
          numberOfLines={1}
        >
          {[child.first_name, child.last_name].filter(Boolean).join(" ")}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 }}>
          <GenderIcon sex={child.sex} />
          <Text style={{ fontSize: 13, color: colors.gray[500], fontWeight: "500" }}>
            {child.sex.charAt(0).toUpperCase() + child.sex.slice(1)}
          </Text>
          <View
            style={{
              width: 3,
              height: 3,
              borderRadius: 1.5,
              backgroundColor: colors.gray[300],
            }}
          />
          <Calendar size={12} color={colors.gray[400]} />
          <Text style={{ fontSize: 13, color: colors.gray[500] }}>{age}</Text>
        </View>
      </View>

      <ChevronRight size={20} color={colors.gray[300]} />
    </Pressable>
  )
}

export default function ChildrenScreen() {
  const { t } = useTranslation()
  const { tabBarSpacing } = useBottomSpacing()
  const { data: children, isLoading, isError, refetch, isRefetching } = useChildren()

  if (isLoading) {
    return (
      <ScreenWrapper withSafeArea={false}>
        <CaregiverHeader />
        <View style={{ paddingHorizontal: 20, paddingTop: 20 }}>
          <ChildShimmer />
          <ChildShimmer />
          <ChildShimmer />
          <ChildShimmer />
        </View>
      </ScreenWrapper>
    )
  }

  if (isError) {
    return (
      <ScreenWrapper withSafeArea={false}>
        <CaregiverHeader />
        <ErrorState onRetry={() => refetch()} />
      </ScreenWrapper>
    )
  }

  return (
    <ScreenWrapper withSafeArea={false}>
      <CaregiverHeader />
      <FlatList
        data={children}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ChildCard child={item} />}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 20,
          paddingBottom: tabBarSpacing,
          flexGrow: children && children.length > 0 ? 0 : 1,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => refetch()}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 16,
            }}
          >
            <View>
              <Text
                style={{
                  fontSize: 24,
                  fontWeight: "800",
                  color: colors.heading,
                  letterSpacing: -0.5,
                }}
              >
                {t("caregiver.children")}
              </Text>
              <Text style={{ fontSize: 13, color: colors.gray[500], marginTop: 2 }}>
                {children && children.length > 0
                  ? t("children.childCount", { count: children.length })
                  : t("children.manageAndTrack")}
              </Text>
            </View>
            <Pressable
              onPress={() => router.push("/(main)/(caregiver)/add-child")}
              style={({ pressed }) => ({
                width: 44,
                height: 44,
                borderRadius: 14,
                backgroundColor: pressed ? colors.primaryDark : colors.primary,
                alignItems: "center",
                justifyContent: "center",
                shadowColor: colors.primary,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.2,
                shadowRadius: 8,
                elevation: 4,
              })}
            >
              <Plus size={24} color="#ffffff" />
            </Pressable>
          </View>
        }
        ListEmptyComponent={
          <View style={{ flex: 1, justifyContent: "center", alignItems: "center", paddingTop: 40 }}>
            <Baby size={64} color={colors.gray[200]} />
            <Text
              style={{
                fontSize: 18,
                fontWeight: "700",
                color: colors.heading,
                marginTop: 16,
              }}
            >
              {t("children.noChildren")}
            </Text>
            <Text
              style={{
                fontSize: 14,
                color: colors.gray[500],
                marginTop: 4,
                textAlign: "center",
                lineHeight: 20,
              }}
            >
              {t("children.noChildrenDesc")}
            </Text>
            <Pressable
              onPress={() => router.push("/(main)/(caregiver)/add-child")}
              style={({ pressed }) => ({
                backgroundColor: pressed ? colors.primaryDark : colors.primary,
                paddingHorizontal: 28,
                paddingVertical: 14,
                borderRadius: 14,
                marginTop: 24,
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                shadowColor: colors.primary,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.2,
                shadowRadius: 8,
                elevation: 4,
              })}
            >
              <Plus size={20} color="#ffffff" />
              <Text style={{ fontSize: 16, fontWeight: "700", color: "#ffffff" }}>
                {t("children.registerChild")}
              </Text>
            </Pressable>
          </View>
        }
      />
    </ScreenWrapper>
  )
}
