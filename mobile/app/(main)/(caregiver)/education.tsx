import { useState, useCallback, useRef } from "react"
import { View, Text, Pressable, FlatList, Image, TextInput, Modal, ScrollView } from "react-native"
import { router } from "expo-router"
import { useQuery } from "@tanstack/react-query"
import { ArrowLeft, ImageIcon, Headphones, Video, XCircle, BookOpen, Search } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { Shimmer } from "@/components/Shimmer"
import { listEducationalContent, getEducationalContentById } from "@/api/education"
import type { EducationalContent } from "@/api/education"
import { colors } from "@/constants/theme"

const CATEGORIES = [
  "Vaccines",
  "Child Health",
  "Nutrition",
  "Myth Busting",
  "Parenting",
]

const CATEGORY_COLORS: Record<string, string> = {
  Vaccines: "#2563eb",
  "Child Health": "#059669",
  Nutrition: "#d97706",
  "Myth Busting": "#7c3aed",
  Parenting: "#0891b2",
}

const MEDIA_ICONS: Record<string, React.ReactNode> = {
  image: <ImageIcon size={18} color="#2563eb" />,
  audio: <Headphones size={18} color="#7c3aed" />,
  video: <Video size={18} color="#dc2626" />,
}

function ContentCardShimmer() {
  return (
    <View
      style={{
        backgroundColor: "#ffffff",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.gray[200],
        padding: 16,
        marginBottom: 10,
      }}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 12 }}>
        <Shimmer width="65%" height={18} borderRadius={999} />
        <Shimmer width={50} height={20} borderRadius={6} />
      </View>
      <View style={{ gap: 6, marginBottom: 8 }}>
        <Shimmer width="100%" height={14} borderRadius={999} />
        <Shimmer width="72%" height={14} borderRadius={999} />
      </View>
      <Shimmer width={90} height={12} borderRadius={999} />
    </View>
  )
}

function ContentCard({ item, onPress }: { item: EducationalContent; onPress: () => void }) {
  const truncated = item.body.length > 120 ? item.body.slice(0, 120) + "..." : item.body
  const catColor = CATEGORY_COLORS[item.category ?? ""] ?? colors.gray[500]

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: pressed ? colors.gray[50] : "#ffffff",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.gray[200],
        padding: 16,
        marginBottom: 10,
      })}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
        <View style={{ flex: 1, marginRight: 12 }}>
          <Text style={{ fontSize: 16, fontWeight: "600", color: colors.gray[800] }} numberOfLines={1}>
            {item.title}
          </Text>
          {item.category && (
            <View
              style={{
                alignSelf: "flex-start",
                borderRadius: 6,
                paddingVertical: 2,
                paddingHorizontal: 8,
                backgroundColor: catColor + "15",
                marginTop: 6,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: "600", color: catColor }}>
                {item.category}
              </Text>
            </View>
          )}
        </View>
        {item.media_type && (
          <View
            style={{
              borderRadius: 6,
              paddingVertical: 3,
              paddingHorizontal: 8,
              backgroundColor: colors.gray[100],
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
            }}
          >
            {MEDIA_ICONS[item.media_type] ?? null}
            <Text style={{ fontSize: 11, fontWeight: "600", color: colors.gray[500], textTransform: "capitalize" }}>
              {item.media_type}
            </Text>
          </View>
        )}
      </View>

      <Text style={{ fontSize: 13, color: colors.gray[600], lineHeight: 18 }}>
        {truncated}
      </Text>

      <Text style={{ fontSize: 11, color: colors.gray[400], marginTop: 8 }}>
        {new Date(item.created_at).toLocaleDateString()}
      </Text>
    </Pressable>
  )
}

export default function EducationScreen() {
  const [page, setPage] = useState(1)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [debouncedSearch, setDebouncedSearch] = useState("")

  const handleSearchChange = useCallback((text: string) => {
    setSearchQuery(text)
    if (searchTimeout.current) clearTimeout(searchTimeout.current)
    searchTimeout.current = setTimeout(() => {
      setDebouncedSearch(text)
      setPage(1)
    }, 400)
  }, [])

  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ["educational-content", page, selectedCategory, debouncedSearch],
    queryFn: async () => {
      const params: Record<string, string | number> = { page, limit: 20, audience: "caregiver" }
      if (selectedCategory) params.category = selectedCategory
      if (debouncedSearch) params.search = debouncedSearch
      const res = await listEducationalContent(params)
      return res.data.data
    },
  })

  const { data: detailItem, isLoading: detailLoading } = useQuery({
    queryKey: ["educational-content-detail", detailId],
    queryFn: async () => {
      const res = await getEducationalContentById(detailId!)
      return res.data.data
    },
    enabled: !!detailId,
  })

  const handleNextPage = useCallback(() => {
    if (data && page < Math.ceil(data.total / data.limit)) {
      setPage((p) => p + 1)
    }
  }, [data, page])

  const handlePrevPage = useCallback(() => {
    if (page > 1) setPage((p) => p - 1)
  }, [page])

  const toggleCategory = useCallback((cat: string) => {
    setSelectedCategory((prev) => (prev === cat ? null : cat))
    setPage(1)
  }, [])

  const renderHeader = () => (
    <View>
      {/* Blue Banner */}
      <View
        style={{
          backgroundColor: colors.primary,
          borderRadius: 16,
          padding: 16,
          flexDirection: "row",
          alignItems: "center",
          gap: 14,
        }}
      >
        <Image
          source={require("../../../assets/svgs/health education child.png")}
          style={{ width: 80, height: 80, borderRadius: 12 }}
          resizeMode="contain"
        />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 22, fontWeight: "700", color: "#ffffff" }}>
            Health Education
          </Text>
          <Text style={{ fontSize: 13, color: "rgba(255,255,255,0.85)", marginTop: 2 }}>
            Learn about vaccines, child care, nutrition and more
          </Text>
        </View>
      </View>

      {/* Search Bar */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: "#ffffff",
          borderRadius: 12,
          borderWidth: 1,
          borderColor: colors.gray[200],
          paddingHorizontal: 14,
          marginTop: 16,
          marginBottom: 12,
        }}
      >
        <Search size={18} color={colors.gray[400]} />
        <TextInput
          value={searchQuery}
          onChangeText={handleSearchChange}
          placeholder="Search educational content..."
          placeholderTextColor={colors.gray[400]}
          style={{
            flex: 1,
            fontSize: 15,
            color: colors.gray[800],
            paddingVertical: 12,
            paddingHorizontal: 10,
          }}
        />
        {searchQuery.length > 0 && (
          <Pressable onPress={() => { setSearchQuery(""); setDebouncedSearch(""); setPage(1) }}>
            <XCircle size={18} color={colors.gray[400]} />
          </Pressable>
        )}
      </View>

      {/* Category Chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
        <View style={{ flexDirection: "row", gap: 8 }}>
          {CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat
            const catColor = CATEGORY_COLORS[cat] ?? colors.gray[500]
            return (
              <Pressable
                key={cat}
                onPress={() => toggleCategory(cat)}
                style={{
                  paddingVertical: 7,
                  paddingHorizontal: 14,
                  borderRadius: 20,
                  backgroundColor: isActive ? catColor : "#ffffff",
                  borderWidth: 1,
                  borderColor: isActive ? catColor : colors.gray[200],
                }}
              >
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "600",
                    color: isActive ? "#ffffff" : catColor,
                  }}
                >
                  {cat}
                </Text>
              </Pressable>
            )
          })}
        </View>
      </ScrollView>
    </View>
  )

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
          Education
        </Text>
      </View>

      {isLoading ? (
        <View style={{ paddingHorizontal: 20, paddingTop: 24 }}>
          {renderHeader()}
          {Array.from({ length: 5 }).map((_, i) => (
            <ContentCardShimmer key={i} />
          ))}
        </View>
      ) : error || !data?.data || data.data.length === 0 ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 24, flexGrow: 1 }}>
          {renderHeader()}
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 40 }}>
            <BookOpen size={48} color={colors.gray[300]} />
            <Text style={{ fontSize: 15, color: colors.gray[500], marginTop: 12, textAlign: "center" }}>
              No educational content available yet.
            </Text>
          </View>
        </ScrollView>
      ) : (
        <FlatList
          data={data.data}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 100 }}
          renderItem={({ item }) => (
            <ContentCard
              item={item}
              onPress={() => setDetailId(item.id)}
            />
          )}
          ListHeaderComponent={renderHeader}
          refreshing={isFetching}
          onRefresh={() => refetch()}
          ListFooterComponent={
            data.total > data.limit ? (
              <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 16, paddingVertical: 16 }}>
                <Pressable
                  onPress={handlePrevPage}
                  disabled={page <= 1}
                  style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, backgroundColor: page <= 1 ? colors.gray[200] : colors.primary }}
                >
                  <Text style={{ fontSize: 14, fontWeight: "600", color: page <= 1 ? colors.gray[500] : "#ffffff" }}>Previous</Text>
                </Pressable>
                <Text style={{ fontSize: 14, color: colors.gray[600] }}>{page} / {Math.ceil(data.total / data.limit)}</Text>
                <Pressable
                  onPress={handleNextPage}
                  disabled={page >= Math.ceil(data.total / data.limit)}
                  style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, backgroundColor: page >= Math.ceil(data.total / data.limit) ? colors.gray[200] : colors.primary }}
                >
                  <Text style={{ fontSize: 14, fontWeight: "600", color: page >= Math.ceil(data.total / data.limit) ? colors.gray[500] : "#ffffff" }}>Next</Text>
                </Pressable>
              </View>
            ) : null
          }
        />
      )}

      {/* Detail Modal */}
      <Modal visible={!!detailId} transparent animationType="slide" onRequestClose={() => setDetailId(null)}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.4)" }}>
          <View
            style={{
              flex: 1,
              backgroundColor: "#E8F0FE",
              marginTop: 60,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              paddingTop: 20,
              paddingHorizontal: 20,
            }}
          >
            {detailLoading ? (
              <View style={{ paddingTop: 24 }}>
                <Shimmer width="70%" height={22} borderRadius={999} />
                <Shimmer width="100%" height={400} borderRadius={12} style={{ marginTop: 20 }} />
              </View>
            ) : detailItem ? (
              <>
                <View style={{ flexDirection: "row", alignItems: "flex-start", marginBottom: 20 }}>
                  <View style={{ flex: 1, marginRight: 12 }}>
                    <Text style={{ fontSize: 18, fontWeight: "700", color: colors.heading }} numberOfLines={2}>
                      {detailItem.title}
                    </Text>
                    {detailItem.category && (
                      <View
                        style={{
                          alignSelf: "flex-start",
                          borderRadius: 6,
                          paddingVertical: 3,
                          paddingHorizontal: 10,
                          backgroundColor: (CATEGORY_COLORS[detailItem.category] ?? colors.gray[500]) + "15",
                          marginTop: 8,
                        }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: "600", color: CATEGORY_COLORS[detailItem.category] ?? colors.gray[500] }}>
                          {detailItem.category}
                        </Text>
                      </View>
                    )}
                  </View>
                  <Pressable
                    onPress={() => setDetailId(null)}
                    style={({ pressed }) => ({
                      width: 36,
                      height: 36,
                      borderRadius: 18,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: pressed ? colors.gray[100] : "transparent",
                    })}
                  >
                    <XCircle size={22} color={colors.gray[500]} />
                  </Pressable>
                </View>

                <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
                  {detailItem.media_type && detailItem.media_url && (
                    <View style={{ borderRadius: 12, overflow: "hidden", marginBottom: 20, backgroundColor: "#000000" }}>
                      {detailItem.media_type === "image" ? (
                        <Image
                          source={{ uri: detailItem.media_url }}
                          style={{ width: "100%", height: 240 }}
                          resizeMode="contain"
                        />
                      ) : (
                        <View style={{ height: 120, alignItems: "center", justifyContent: "center", gap: 8 }}>
                          {detailItem.media_type === "audio" ? (
                            <Headphones size={40} color="#ffffff" />
                          ) : (
                            <Video size={40} color="#ffffff" />
                          )}
                          <Text style={{ fontSize: 13, color: "#9CA3AF", textTransform: "capitalize" }}>
                            {detailItem.media_type} — tap to open
                          </Text>
                        </View>
                      )}
                    </View>
                  )}

                  <View
                    style={{
                      backgroundColor: "#ffffff",
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: colors.gray[200],
                      padding: 16,
                    }}
                  >
                    <Text style={{ fontSize: 15, color: colors.gray[800], lineHeight: 22 }}>
                      {detailItem.body}
                    </Text>
                  </View>

                  <Text style={{ fontSize: 12, color: colors.gray[400], marginTop: 16 }}>
                    Published: {detailItem.published_at ? new Date(detailItem.published_at).toLocaleDateString() : "Draft"}
                  </Text>
                </ScrollView>
              </>
            ) : null}
          </View>
        </View>
      </Modal>
    </ScreenWrapper>
  )
}
