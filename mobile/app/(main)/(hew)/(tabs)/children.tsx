import { useMemo, useState } from "react"
import { View, Text, Pressable, FlatList, TextInput, Image } from "react-native"
import { useTranslation } from "react-i18next"
import { router } from "expo-router"
import { useQuery } from "@tanstack/react-query"
import { Search, XCircle, Baby, ChevronRight } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { useBottomSpacing } from "@/hooks/useBottomSpacing"
import { HewHeader } from "@/components/HewHeader"
import { Shimmer } from "@/components/Shimmer"
import { useAuthStore } from "@/store/authStore"
import { listChildren, type Child } from "@/api/children"
import { colors } from "@/constants/theme"

function ageLabel(dob: string): string {
  const birth = new Date(dob)
  const now = new Date()
  let months = (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth())
  if (now.getDate() < birth.getDate()) months -= 1
  if (months < 12) return `${Math.max(0, months)}m`
  const years = Math.floor(months / 12)
  return `${years}y ${months % 12}m`
}

function ChildRow({ child, onPress }: { child: Child; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: pressed ? colors.gray[50] : "#ffffff",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.gray[200],
        padding: 12,
        marginBottom: 10,
      })}
    >
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: 22,
          backgroundColor: colors.primaryLight,
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          marginRight: 12,
        }}
      >
        {child.photo_url ? (
          <Image source={{ uri: child.photo_url }} style={{ width: 44, height: 44 }} />
        ) : (
          <Baby size={22} color={colors.primary} />
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 15, fontWeight: "600", color: colors.gray[800] }} numberOfLines={1}>
          {child.first_name} {child.last_name ?? ""}
        </Text>
        <Text style={{ fontSize: 12, color: colors.gray[500], textTransform: "capitalize" }}>
          {child.sex} · {ageLabel(child.date_of_birth)}
        </Text>
      </View>
      <ChevronRight size={18} color={colors.gray[300]} />
    </Pressable>
  )
}

export default function HewChildrenScreen() {
  const { t } = useTranslation()
  const { tabBarSpacing } = useBottomSpacing()
  const kebeleId = useAuthStore((s) => s.profile?.kebele_id)
  const [search, setSearch] = useState("")

  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["children", "hew", kebeleId],
    queryFn: async () => (await listChildren({ kebele_id: kebeleId, limit: 100 })).data.data,
    enabled: !!kebeleId,
  })

  const items = useMemo(() => {
    const list = data?.data ?? []
    const term = search.trim().toLowerCase()
    if (!term) return list
    return list.filter((c) =>
      `${c.first_name} ${c.last_name ?? ""}`.toLowerCase().includes(term),
    )
  }, [data, search])

  return (
    <ScreenWrapper withSafeArea={false}>
      <HewHeader />
      <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
        <Text style={{ fontSize: 22, fontWeight: "800", color: colors.heading, marginBottom: 12 }}>
          {t("hewChildren.title")}
        </Text>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: "#ffffff",
            borderRadius: 12,
            borderWidth: 1,
            borderColor: colors.gray[200],
            paddingHorizontal: 14,
          }}
        >
          <Search size={18} color={colors.gray[400]} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t("hewChildren.searchPlaceholder")}
            placeholderTextColor={colors.gray[400]}
            style={{ flex: 1, fontSize: 15, color: colors.gray[800], paddingVertical: 12, paddingHorizontal: 10 }}
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch("")}>
              <XCircle size={18} color={colors.gray[400]} />
            </Pressable>
          )}
        </View>
      </View>

      {isLoading ? (
        <View style={{ paddingHorizontal: 20, paddingTop: 16 }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <Shimmer key={i} width="100%" height={68} borderRadius={14} style={{ marginBottom: 10 }} />
          ))}
        </View>
      ) : isError || items.length === 0 ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40 }}>
          <Baby size={48} color={colors.gray[300]} />
          <Text style={{ fontSize: 15, color: colors.gray[500], marginTop: 12, textAlign: "center" }}>
            {t("hewChildren.empty")}
          </Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(c) => c.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: tabBarSpacing }}
          renderItem={({ item }) => (
            <ChildRow
              child={item}
              onPress={() => router.push(`/(main)/(hew)/child-detail?id=${item.id}`)}
            />
          )}
          refreshing={isFetching}
          onRefresh={refetch}
        />
      )}
    </ScreenWrapper>
  )
}
