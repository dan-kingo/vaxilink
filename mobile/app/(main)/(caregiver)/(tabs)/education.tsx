import React, { useState, useCallback, useRef, useEffect, useMemo } from "react"
import { View, Text, Pressable, FlatList, Image, TextInput, Modal, ScrollView, KeyboardAvoidingView, Platform, Alert } from "react-native"
import { useTranslation } from "react-i18next"
import { useQuery } from "@tanstack/react-query"
import { ImageIcon, Headphones, Video, XCircle, BookOpen, Search, LucideRefreshCcw, Paperclip, Download } from "lucide-react-native"
import { File, Paths } from "expo-file-system"
import * as Sharing from "expo-sharing"
import { ScreenWrapper } from "@/components/layout"
import { useBottomSpacing } from "@/hooks/useBottomSpacing"
import { CaregiverHeader } from "@/components/CaregiverHeader"
import { Shimmer } from "@/components/Shimmer"
import { VideoAttachment } from "@/components/VideoAttachment"
import { listEducationalContent, getEducationalContentById, incrementContentView } from "@/api/education"
import type { EducationalContent, EducationalContentDetail } from "@/api/education"
import { colors } from "@/constants/theme"

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&#039;/g, "'")
    .replace(/\n\s*\n/g, "\n")
    .trim()
}

async function downloadAndOpen(url: string, fileName: string) {
  try {
    const download = await File.downloadFileAsync(url, new File(Paths.cache, fileName))
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(download.uri, {
        mimeType: "application/octet-stream",
        dialogTitle: fileName,
      })
    } else {
      Alert.alert("Download complete", `File saved to: ${download.uri}`)
    }
  } catch {
    Alert.alert("Download failed", "Could not download the file. Check your connection and try again.")
  }
}

function isImageType(contentType: string | null): boolean {
  if (!contentType) return false
  return contentType.startsWith("image/")
}

function isVideoType(contentType: string | null): boolean {
  if (!contentType) return false
  return contentType.startsWith("video/")
}

function isPdfType(contentType: string | null, fileName: string): boolean {
  if (contentType === "application/pdf") return true
  return fileName.toLowerCase().endsWith(".pdf")
}

function formatFileSize(bytes: number): string {
  if (!bytes) return "0 B"
  const units = ["B", "KB", "MB", "GB"]
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)))
  const value = bytes / Math.pow(1024, i)
  return `${value.toFixed(value >= 10 || i === 0 ? 0 : 1)} ${units[i]}`
}

function HtmlBody({ html }: { html: string }) {
  const segments = useMemo(() => {
    const parts: { type: "heading" | "paragraph" | "list" | "text"; content: string }[] = []
    let remaining = html

    while (remaining.length > 0) {
      const h2Match = remaining.match(/^<h2>(.*?)<\/h2>/i)
      if (h2Match) {
        parts.push({ type: "heading", content: stripHtml(h2Match[1]) })
        remaining = remaining.slice(h2Match[0].length)
        continue
      }
      const h3Match = remaining.match(/^<h3>(.*?)<\/h3>/i)
      if (h3Match) {
        parts.push({ type: "heading", content: stripHtml(h3Match[1]) })
        remaining = remaining.slice(h3Match[0].length)
        continue
      }
      const ulMatch = remaining.match(/^<ul>(.*?)<\/ul>/is)
      if (ulMatch) {
        parts.push({ type: "list", content: ulMatch[1] })
        remaining = remaining.slice(ulMatch[0].length)
        continue
      }
      const pMatch = remaining.match(/^<p>(.*?)<\/p>/i)
      if (pMatch) {
        parts.push({ type: "paragraph", content: stripHtml(pMatch[1]) })
        remaining = remaining.slice(pMatch[0].length)
        continue
      }
      const brMatch = remaining.match(/^<br\s*\/?>/i)
      if (brMatch) {
        remaining = remaining.slice(brMatch[0].length)
        continue
      }
      const tagMatch = remaining.match(/^<[^>]*>/)
      if (tagMatch) {
        remaining = remaining.slice(tagMatch[0].length)
        continue
      }
      const textEnd = remaining.search(/</)
      if (textEnd === -1) {
        const text = stripHtml(remaining)
        if (text) parts.push({ type: "text", content: text })
        remaining = ""
      } else {
        const text = stripHtml(remaining.slice(0, textEnd))
        if (text) parts.push({ type: "text", content: text })
        remaining = remaining.slice(textEnd)
      }
    }
    return parts
  }, [html])

  return (
    <View style={{ gap: 10 }}>
      {segments.map((seg, i) => {
        if (seg.type === "heading") {
          return (
            <Text key={i} style={{ fontSize: 17, fontWeight: "700", color: colors.heading, marginTop: 4 }}>
              {seg.content}
            </Text>
          )
        }
        if (seg.type === "list") {
          const items = seg.content.match(/<li>(.*?)<\/li>/gi)
          return (
            <View key={i} style={{ gap: 4, paddingLeft: 8 }}>
              {(items ?? []).map((li, j) => (
                <View key={j} style={{ flexDirection: "row", gap: 8 }}>
                  <Text style={{ fontSize: 15, color: colors.gray[600], lineHeight: 22 }}>•</Text>
                  <Text style={{ flex: 1, fontSize: 15, color: colors.gray[800], lineHeight: 22 }}>
                    {stripHtml(li)}
                  </Text>
                </View>
              ))}
            </View>
          )
        }
        return (
          <Text key={i} style={{ fontSize: 15, color: colors.gray[800], lineHeight: 22 }}>
            {seg.content}
          </Text>
        )
      })}
    </View>
  )
}

const CATEGORY_KEYS = ["vaccines", "childHealth", "nutrition", "mythBusting", "parenting"] as const

const CATEGORY_DISPLAY: Record<string, string> = {
  vaccines: "Vaccines",
  childHealth: "Child Health",
  nutrition: "Nutrition",
  mythBusting: "Myth Busting",
  parenting: "Parenting",
}

const CATEGORY_COLORS: Record<string, string> = {
  vaccines: "#2563eb",
  childHealth: "#059669",
  nutrition: "#d97706",
  mythBusting: "#7c3aed",
  parenting: "#0891b2",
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

function EducationBanner() {
  const { t } = useTranslation()

  return (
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
        source={require("../../../../assets/svgs/health education child.png")}
        style={{ width: 80, height: 80, borderRadius: 12 }}
        resizeMode="contain"
      />
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 22, fontWeight: "700", color: "#ffffff" }}>
          {t("education.title")}
        </Text>
        <Text style={{ fontSize: 13, color: "rgba(255,255,255,0.85)", marginTop: 2 }}>
          {t("education.subtitle")}
        </Text>
      </View>
    </View>
  )
}

function EducationSearchFilter({
  searchQuery,
  onSearchChange,
  onCategoryToggle,
  onClearSearch,
  selectedCategory,
}: {
  searchQuery: string
  onSearchChange: (text: string) => void
  onCategoryToggle: (key: string) => void
  onClearSearch: () => void
  selectedCategory: string | null
}) {
  const { t } = useTranslation()

  return (
    <View>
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
          value={searchQuery}
          onChangeText={onSearchChange}
          placeholder={t("education.searchPlaceholder")}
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
          <Pressable onPress={onClearSearch}>
            <XCircle size={18} color={colors.gray[400]} />
          </Pressable>
        )}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12, marginBottom: 8 }}>
        <View style={{ flexDirection: "row", gap: 8 }}>
          {CATEGORY_KEYS.map((key) => {
            const isActive = selectedCategory === key
            const catColor = CATEGORY_COLORS[key] ?? colors.gray[500]
            return (
              <Pressable
                key={key}
                onPress={() => onCategoryToggle(key)}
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
                  {t(`education.categories.${key}`)}
                </Text>
              </Pressable>
            )
          })}
        </View>
      </ScrollView>
    </View>
  )
}

const ContentCard = React.memo(function ContentCard({ item, onPress }: { item: EducationalContent; onPress: (id: string) => void }) {
  const { t } = useTranslation()
  const preview = useMemo(() => {
    if (item.short_description) return item.short_description
    const stripped = stripHtml(item.body)
    return stripped.length > 120 ? stripped.slice(0, 120) + "..." : stripped
  }, [item])
  const catInfo = useMemo(() => {
    const entry = Object.entries(CATEGORY_DISPLAY).find(([, v]) => v === item.category)
    const key = entry?.[0]
    const color = (key ? CATEGORY_COLORS[key] : null) ?? colors.gray[500]
    return { key, color }
  }, [item.category])
  const imageUri = item.media_type === "image" && item.media_url ? item.media_url : item.thumbnail_url

  return (
    <Pressable
      onPress={() => onPress(item.id)}
      style={({ pressed }) => ({
        backgroundColor: pressed ? colors.gray[50] : "#ffffff",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.gray[200],
        overflow: "hidden",
        marginBottom: 10,
      })}
    >
      {imageUri && (
        <Image
          source={{ uri: imageUri }}
          style={{ width: "100%", height: 160 }}
          resizeMode="cover"
        />
      )}

      <View style={{ padding: 16, paddingTop: imageUri ? 12 : 16 }}>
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
                  backgroundColor: catInfo.color + "15",
                  marginTop: 6,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: "600", color: catInfo.color }}>
                  {t(`education.categories.${catInfo.key ?? ""}`, { defaultValue: item.category })}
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
          {preview}
        </Text>

        <Text style={{ fontSize: 11, color: colors.gray[400], marginTop: 8 }}>
          {new Date(item.created_at).toLocaleDateString()}
        </Text>
      </View>
    </Pressable>
  )
})

export default function EducationScreen() {
  const { t } = useTranslation()
  const { tabBarSpacing, screenSpacing } = useBottomSpacing()
  const [page, setPage] = useState(1)
  const [allItems, setAllItems] = useState<EducationalContent[]>([])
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
      setAllItems([])
    }, 400)
  }, [])

  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ["educational-content", page, selectedCategory, debouncedSearch],
    queryFn: async () => {
      // Caregivers see content targeted at caregivers as well as "all" audiences.
      const params: Record<string, string | number | boolean> = { page, limit: 10, audience: "caregiver,all", is_published: true }
      if (selectedCategory) params.category = CATEGORY_DISPLAY[selectedCategory]
      if (debouncedSearch) params.search = debouncedSearch
      const res = await listEducationalContent(params)
      return res.data.data
    },
  })

  const { data: detailItem, isLoading: detailLoading } = useQuery({
    queryKey: ["educational-content-detail", detailId],
    queryFn: async () => {
      const res = await getEducationalContentById(detailId!)
      return res.data.data as EducationalContentDetail
    },
    enabled: !!detailId,
  })

  const totalPages = data ? Math.ceil(data.total / data.limit) : 0

  const handleLoadMore = useCallback(() => {
    if (page < totalPages) {
      setPage((p) => p + 1)
    }
  }, [page, totalPages])

  const toggleCategory = useCallback((key: string) => {
    setSelectedCategory((prev) => (prev === key ? null : key))
    setPage(1)
    setAllItems([])
  }, [])

  const handleClearSearch = useCallback(() => {
    setSearchQuery("")
    setDebouncedSearch("")
    setPage(1)
    setAllItems([])
  }, [])

  const hasMore = page < totalPages

  const handleOpenDetail = useCallback((id: string) => {
    setDetailId(id)
    // Register a view (best-effort) so engagement metrics match the web dashboard.
    incrementContentView(id).catch(() => {})
  }, [])

  const renderItem = useCallback(
    ({ item }: { item: EducationalContent }) => (
      <ContentCard item={item} onPress={handleOpenDetail} />
    ),
    [],
  )

  const keyExtractor = useCallback((item: EducationalContent) => item.id, [])

  useEffect(() => {
    if (data?.data) {
      if (page === 1) {
        setAllItems(data.data)
      } else {
        setAllItems((prev) => [...prev, ...data.data])
      }
    }
  }, [data, page])

  const listHeader = <View style={{ paddingBottom: 8 }}><EducationBanner /></View>

  const searchFilterBar = (
    <EducationSearchFilter
      selectedCategory={selectedCategory}
      searchQuery={searchQuery}
      onSearchChange={handleSearchChange}
      onCategoryToggle={toggleCategory}
      onClearSearch={handleClearSearch}
    />
  )

  return (
    <ScreenWrapper withSafeArea={false}>
      <CaregiverHeader />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
      >
        <View style={{ paddingHorizontal: 20, paddingTop: 16 }}>
          {searchFilterBar}
        </View>

        {isLoading && allItems.length === 0 ? (
          <View style={{ paddingHorizontal: 20, paddingTop: 12 }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <ContentCardShimmer key={i} />
            ))}
          </View>
        ) : error || allItems.length === 0 ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 20 }}>
            <BookOpen size={48} color={colors.gray[300]} />
            <Text style={{ fontSize: 15, color: colors.gray[500], marginTop: 12, textAlign: "center" }}>
              {t("education.empty")}
            </Text>
          </View>
        ) : (
          <FlatList
            data={allItems}
            keyExtractor={keyExtractor}
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: tabBarSpacing }}
            keyboardShouldPersistTaps="handled"
            ListHeaderComponent={listHeader}
            renderItem={renderItem}
            refreshing={isFetching}
            onRefresh={() => { setPage(1); setAllItems([]); refetch() }}
            removeClippedSubviews
            windowSize={7}
            maxToRenderPerBatch={10}
            initialNumToRender={6}
            ListFooterComponent={
              hasMore ? (
                <View style={{ alignItems: "center", paddingVertical: 16 }}>
                  <Pressable
                    onPress={handleLoadMore}
                    disabled={isFetching}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 8,
                      paddingHorizontal: 20,
                      paddingVertical: 10,
                      borderRadius: 164,
                      backgroundColor: isFetching ? colors.gray[200] : colors.primary,
                    }}
                  >
                    <LucideRefreshCcw size={18} color={isFetching ? colors.gray[500] : "#ffffff"} />
                    <Text style={{ fontSize: 14, fontWeight: "600", color: isFetching ? colors.gray[500] : "#ffffff" }}>
                      {t("education.loadMore")}
                    </Text>
                  </Pressable>
                </View>
              ) : null
            }
          />
        )}
      </KeyboardAvoidingView>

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
                          backgroundColor: (CATEGORY_COLORS[Object.entries(CATEGORY_DISPLAY).find(([, v]) => v === detailItem.category)?.[0] ?? ""] ?? colors.gray[500]) + "15",
                          marginTop: 8,
                        }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: "600", color: CATEGORY_COLORS[Object.entries(CATEGORY_DISPLAY).find(([, v]) => v === detailItem.category)?.[0] ?? ""] ?? colors.gray[500] }}>
                          {t(`education.categories.${Object.entries(CATEGORY_DISPLAY).find(([, v]) => v === detailItem.category)?.[0] ?? ""}`, { defaultValue: detailItem.category })}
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

                <ScrollView contentContainerStyle={{ paddingBottom: screenSpacing }}>
                  {(detailItem.media_type && detailItem.media_url) || detailItem.thumbnail_url ? (
                    <View style={{ borderRadius: 12, overflow: "hidden", marginBottom: 20, backgroundColor: "#000000" }}>
                      {detailItem.media_type === "image" && detailItem.media_url ? (
                        <Image
                          source={{ uri: detailItem.media_url }}
                          style={{ width: "100%", height: 240 }}
                          resizeMode="contain"
                        />
                      ) : detailItem.thumbnail_url && !detailItem.media_url ? (
                        <Image
                          source={{ uri: detailItem.thumbnail_url }}
                          style={{ width: "100%", height: 200 }}
                          resizeMode="cover"
                        />
                      ) : (
                        <View style={{ height: 120, alignItems: "center", justifyContent: "center", gap: 8 }}>
                          {detailItem.media_type === "audio" ? (
                            <Headphones size={40} color="#ffffff" />
                          ) : (
                            <Video size={40} color="#ffffff" />
                          )}
                          <Text style={{ fontSize: 13, color: "#9CA3AF", textTransform: "capitalize" }}>
                            {detailItem.media_type} — {t("education.tapToOpen")}
                          </Text>
                        </View>
                      )}
                    </View>
                  ) : null}

                  <View
                    style={{
                      backgroundColor: "#ffffff",
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: colors.gray[200],
                      padding: 16,
                    }}
                  >
                    <HtmlBody html={detailItem.body} />
                  </View>

                  {detailItem.attachments && detailItem.attachments.length > 0 && (
                    <View
                      style={{
                        backgroundColor: "#ffffff",
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: colors.gray[200],
                        padding: 16,
                        marginTop: 16,
                      }}
                    >
                      <Text style={{ fontSize: 14, fontWeight: "700", color: colors.heading, marginBottom: 12 }}>
                        Attachments
                      </Text>
                      {detailItem.attachments.map((att) => {
                        if (isImageType(att.content_type)) {
                          return (
                            <View key={att.id} style={{ marginBottom: 12 }}>
                              <Image
                                source={{ uri: att.file_url }}
                                style={{ width: "100%", height: 200, borderRadius: 8 }}
                                resizeMode="cover"
                              />
                              <Text style={{ fontSize: 12, color: colors.gray[500], marginTop: 6 }}>
                                {att.file_name} · {formatFileSize(att.file_size)}
                              </Text>
                            </View>
                          )
                        }
                        if (isVideoType(att.content_type)) {
                          return (
                            <VideoAttachment
                              key={att.id}
                              fileUrl={att.file_url}
                              fileName={att.file_name}
                              fileSize={att.file_size}
                              onDownload={downloadAndOpen}
                            />
                          )
                        }
                        const isPdf = isPdfType(att.content_type, att.file_name)
                        return (
                          <Pressable
                            key={att.id}
                            onPress={() => downloadAndOpen(att.file_url, att.file_name)}
                            style={({ pressed }) => ({
                              flexDirection: "row",
                              alignItems: "center",
                              gap: 12,
                              paddingVertical: 12,
                              paddingHorizontal: 12,
                              borderRadius: 10,
                              backgroundColor: pressed ? colors.gray[50] : "transparent",
                              borderWidth: 1,
                              borderColor: isPdf ? "#FCA5A5" : colors.gray[200],
                              marginBottom: 8,
                            })}
                          >
                            <View
                              style={{
                                width: 44,
                                height: 44,
                                borderRadius: 10,
                                backgroundColor: isPdf ? "#FEE2E2" : "#F3F4F6",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              {isPdf ? (
                                <Text style={{ fontSize: 14, fontWeight: "800", color: "#DC2626" }}>PDF</Text>
                              ) : (
                                <Paperclip size={22} color={colors.gray[400]} />
                              )}
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text style={{ fontSize: 14, fontWeight: "500", color: colors.primary }} numberOfLines={1}>
                                {att.file_name}
                              </Text>
                              <Text style={{ fontSize: 11, color: colors.gray[400] }}>
                                {formatFileSize(att.file_size)}
                              </Text>
                            </View>
                            <Download size={18} color={colors.primary} />
                          </Pressable>
                        )
                      })}
                    </View>
                  )}

                  <Text style={{ fontSize: 12, color: colors.gray[400], marginTop: 16 }}>
                    {t("education.published")}: {detailItem.published_at ? new Date(detailItem.published_at).toLocaleDateString() : t("education.draft")}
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
