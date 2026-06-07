import { useState, useCallback, useRef } from "react"
import { View, Text, Pressable, FlatList, RefreshControl, ActivityIndicator } from "react-native"
import { useTranslation } from "react-i18next"
import { router, useFocusEffect } from "expo-router"
import { ArrowLeft, Bell, CheckCheck, Syringe, AlertTriangle, BookOpen, Megaphone } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { colors } from "@/constants/theme"
import { useAuthStore } from "@/store/authStore"
import { getNotifications, markNotificationRead, markAllNotificationsRead, getUnreadCount } from "@/api/notifications"
import type { NotificationItem } from "@/api/notifications"

const NOTIF_ICONS: Record<string, React.ReactNode> = {
  reminder: <Syringe size={20} color="#2563eb" />,
  missed: <AlertTriangle size={20} color="#dc2626" />,
  educational: <BookOpen size={20} color="#059669" />,
  update: <Megaphone size={20} color="#d97706" />,
}

function getIcon(notification: NotificationItem): React.ReactNode {
  const data = notification.data ?? {}
  const type = typeof data.type === "string" ? data.type : "update"
  return NOTIF_ICONS[type] ?? <Bell size={20} color="#7c3aed" />
}

function getIconBg(notification: NotificationItem): string {
  const data = notification.data ?? {}
  const type = typeof data.type === "string" ? data.type : "update"
  const colors_map: Record<string, string> = {
    reminder: "#eff6ff",
    missed: "#fef2f2",
    educational: "#f0fdf4",
    update: "#fffbeb",
  }
  return colors_map[type] ?? "#f5f3ff"
}

function timeAgo(dateStr: string, t: (key: string, opts?: Record<string, unknown>) => string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return t("notificationInbox.justNow")
  if (mins < 60) return t("notificationInbox.minutesAgo", { count: mins })
  const hours = Math.floor(mins / 60)
  if (hours < 24) return t("notificationInbox.hoursAgo", { count: hours })
  const days = Math.floor(hours / 24)
  if (days < 7) return t("notificationInbox.daysAgo", { count: days })
  const weeks = Math.floor(days / 7)
  return t("notificationInbox.weeksAgo", { count: weeks })
}

export default function NotificationsScreen() {
  const { t } = useTranslation()
  const profileId = useAuthStore((s) => s.profile?.id)
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [markingAll, setMarkingAll] = useState(false)
  const mountedRef = useRef(true)

  const fetchNotifications = useCallback(async (pageNum: number, isRefresh = false) => {
    if (!profileId) return
    try {
      if (isRefresh) setRefreshing(true)
      else if (pageNum === 1) setLoading(true)

      const res = await getNotifications(pageNum, 20)
      const data = res.data.data
      if (!data) return

      if (pageNum === 1) {
        setNotifications(data.data)
      } else {
        setNotifications((prev) => [...prev, ...data.data])
      }
      setTotal(data.total)
      setPage(pageNum)
    } catch {
      // silent
    } finally {
      if (mountedRef.current) {
        setLoading(false)
        setRefreshing(false)
        setLoadingMore(false)
      }
    }
  }, [profileId])

  const fetchUnread = useCallback(async () => {
    if (!profileId) return
    try {
      const res = await getUnreadCount()
      if (res.data.data) {
        setUnreadCount(res.data.data.unread_count)
      }
    } catch {
      // silent
    }
  }, [profileId])

  useFocusEffect(
    useCallback(() => {
      mountedRef.current = true
      fetchNotifications(1)
      fetchUnread()
      return () => {
        mountedRef.current = false
      }
    }, [fetchNotifications, fetchUnread])
  )

  const handleRefresh = useCallback(() => {
    setPage(1)
    fetchNotifications(1, true)
    fetchUnread()
  }, [fetchNotifications, fetchUnread])

  const handleLoadMore = useCallback(() => {
    if (loadingMore || notifications.length >= total) return
    setLoadingMore(true)
    fetchNotifications(page + 1)
  }, [loadingMore, notifications.length, total, page, fetchNotifications])

  const handleMarkRead = useCallback(async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    )
    setUnreadCount((prev) => Math.max(0, prev - 1))
    try {
      await markNotificationRead(id)
    } catch {
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: false } : n))
      )
      setUnreadCount((prev) => prev + 1)
    }
  }, [])

  const handleMarkAllRead = useCallback(async () => {
    setMarkingAll(true)
    const prevNotifications = [...notifications]
    const prevUnread = unreadCount
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
    setUnreadCount(0)
    try {
      await markAllNotificationsRead()
    } catch {
      setNotifications(prevNotifications)
      setUnreadCount(prevUnread)
    } finally {
      setMarkingAll(false)
    }
  }, [notifications, unreadCount])

  const renderItem = useCallback(({ item }: { item: NotificationItem }) => (
    <Pressable
      onPress={() => {
        if (!item.is_read) handleMarkRead(item.id)
      }}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "flex-start",
        backgroundColor: pressed ? colors.gray[50] : item.is_read ? "#ffffff" : "#f8faff",
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: colors.gray[100],
      })}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: getIconBg(item),
          alignItems: "center",
          justifyContent: "center",
          marginRight: 12,
          marginTop: 2,
        }}
      >
        {getIcon(item)}
      </View>

      <View style={{ flex: 1, marginRight: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text
            style={{
              flex: 1,
              fontSize: 14,
              fontWeight: item.is_read ? "500" : "700",
              color: item.is_read ? colors.gray[600] : colors.heading,
            }}
            numberOfLines={1}
          >
            {item.title}
          </Text>
          <Text style={{ fontSize: 11, color: colors.gray[400], flexShrink: 0 }}>
            {timeAgo(item.created_at, t)}
          </Text>
        </View>
        <Text
          style={{
            fontSize: 13,
            color: item.is_read ? colors.gray[400] : colors.gray[500],
            marginTop: 2,
            lineHeight: 18,
          }}
          numberOfLines={2}
        >
          {item.body}
        </Text>
      </View>

      {!item.is_read && (
        <View
          style={{
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: colors.primary,
            marginTop: 6,
            flexShrink: 0,
          }}
        />
      )}
    </Pressable>
  ), [handleMarkRead, t])

  const renderHeader = () => (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 14,
        borderBottomWidth: 1,
        borderBottomColor: colors.gray[100],
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => ({
            width: 36,
            height: 36,
            borderRadius: 18,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: pressed ? colors.gray[100] : "transparent",
          })}
        >
          <ArrowLeft size={22} color={colors.gray[700]} />
        </Pressable>
        <Text style={{ fontSize: 17, fontWeight: "700", color: colors.heading }}>
          {t("notificationInbox.title")}
        </Text>
        {unreadCount > 0 && (
          <View
            style={{
              backgroundColor: colors.primary,
              borderRadius: 10,
              paddingHorizontal: 7,
              paddingVertical: 2,
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: "700", color: "#ffffff" }}>
              {unreadCount}
            </Text>
          </View>
        )}
      </View>

      {unreadCount > 0 && (
        <Pressable
          onPress={handleMarkAllRead}
          disabled={markingAll}
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
            paddingVertical: 6,
            paddingHorizontal: 12,
            borderRadius: 8,
            backgroundColor: pressed ? colors.gray[100] : colors.gray[50],
          })}
        >
          {markingAll ? (
            <ActivityIndicator size={14} color={colors.primary} />
          ) : (
            <CheckCheck size={16} color={colors.primary} />
          )}
          <Text style={{ fontSize: 13, fontWeight: "600", color: colors.primary }}>
            {t("notificationInbox.markAllRead")}
          </Text>
        </Pressable>
      )}
    </View>
  )

  const renderEmpty = () => {
    if (loading) return null
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 80, paddingHorizontal: 40 }}>
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 36,
            backgroundColor: colors.gray[100],
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 20,
          }}
        >
          <Bell size={32} color={colors.gray[300]} />
        </View>
        <Text style={{ fontSize: 16, fontWeight: "600", color: colors.gray[500], marginBottom: 6 }}>
          {t("notificationInbox.empty")}
        </Text>
        <Text style={{ fontSize: 13, color: colors.gray[400], textAlign: "center", lineHeight: 18 }}>
          {t("notificationInbox.emptyDesc")}
        </Text>
      </View>
    )
  }

  const renderFooter = () => {
    if (!loadingMore) return null
    return (
      <View style={{ paddingVertical: 20, alignItems: "center" }}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    )
  }

  return (
    <ScreenWrapper>
      {loading && notifications.length === 0 ? (
        <View>
          {renderHeader()}
          <View style={{ padding: 20, gap: 12 }}>
            {[1, 2, 3, 4, 5].map((i) => (
              <View key={i} style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.gray[100] }} />
                <View style={{ flex: 1, gap: 6 }}>
                  <View style={{ width: "60%", height: 14, borderRadius: 7, backgroundColor: colors.gray[100] }} />
                  <View style={{ width: "90%", height: 12, borderRadius: 6, backgroundColor: colors.gray[50] }} />
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={renderFooter}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.3}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 100 }}
        />
      )}
    </ScreenWrapper>
  )
}
