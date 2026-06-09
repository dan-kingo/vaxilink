import { useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  Pressable,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  Image,
} from "react-native";
import { useTranslation } from "react-i18next";
import { router, useFocusEffect } from "expo-router";
import {
  ArrowLeft,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Syringe,
  AlertTriangle,
  BookOpen,
  Megaphone,
} from "lucide-react-native";
import { ScreenWrapper } from "@/components/layout";
import { colors } from "@/constants/theme";
import { useAuthStore } from "@/store/authStore";
import { useEventStream } from "@/hooks/useEventStream";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getUnreadCount,
} from "@/api/notifications";
import { getMyReminders } from "@/api/reminders";
import type { NotificationItem } from "@/api/notifications";
import type { ReminderItem } from "@/api/reminders";

const bellImage = require("../../../assets/svgs/notification screen bell.png");

const NOTIF_ICONS: Record<string, React.ReactNode> = {
  reminder: <Syringe size={20} color="#2563eb" />,
  missed: <AlertTriangle size={20} color="#dc2626" />,
  educational: <BookOpen size={20} color="#059669" />,
  update: <Megaphone size={20} color="#d97706" />,
};

function getIcon(notification: NotificationItem): React.ReactNode {
  const data = notification.data ?? {};
  const type = typeof data.type === "string" ? data.type : "update";
  return NOTIF_ICONS[type] ?? <Syringe size={20} color="#7c3aed" />;
}

function getIconBg(notification: NotificationItem): string {
  const data = notification.data ?? {};
  const type = typeof data.type === "string" ? data.type : "update";
  const colorsMap: Record<string, string> = {
    reminder: "#eff6ff",
    missed: "#fef2f2",
    educational: "#f0fdf4",
    update: "#fffbeb",
  };
  return colorsMap[type] ?? "#f5f3ff";
}

function timeAgo(
  dateStr: string,
  t: (key: string, opts?: Record<string, unknown>) => string,
): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return t("notificationInbox.justNow");
  if (mins < 60) return t("notificationInbox.minutesAgo", { count: mins });
  const hours = Math.floor(mins / 60);
  if (hours < 24) return t("notificationInbox.hoursAgo", { count: hours });
  const days = Math.floor(hours / 24);
  if (days < 7) return t("notificationInbox.daysAgo", { count: days });
  const weeks = Math.floor(days / 7);
  return t("notificationInbox.weeksAgo", { count: weeks });
}

export default function NotificationsScreen() {
  const { t } = useTranslation();
  const profileId = useAuthStore((s) => s.profile?.id);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [remindersOpen, setRemindersOpen] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);
  const mountedRef = useRef(true);

  const fetchNotifications = useCallback(
    async (pageNum: number, isRefresh = false) => {
      if (!profileId) return;
      try {
        if (isRefresh) setRefreshing(true);
        else if (pageNum === 1) setLoading(true);

        const res = await getNotifications(pageNum, 20);
        const data = res.data.data;
        if (!data) return;

        if (pageNum === 1) {
          setNotifications(data.data);
        } else {
          setNotifications((prev) => [...prev, ...data.data]);
        }
        setTotal(data.total);
        setPage(pageNum);
      } catch {
        // silent
      } finally {
        if (mountedRef.current) {
          setLoading(false);
          setRefreshing(false);
          setLoadingMore(false);
        }
      }
    },
    [profileId],
  );

  const fetchUnread = useCallback(async () => {
    if (!profileId) return;
    try {
      const res = await getUnreadCount();
      if (res.data.data) {
        setUnreadCount(res.data.data.unread_count);
      }
    } catch {
      // silent
    }
  }, [profileId]);

  const fetchReminders = useCallback(async () => {
    if (!profileId) return;
    try {
      const res = await getMyReminders();
      if (res.data.data) {
        setReminders(res.data.data);
      }
    } catch {
      // silent
    }
  }, [profileId]);

  useEventStream("notification.new", () => {
    fetchUnread();
    fetchNotifications(1);
  });

  useEventStream("reminder.created", () => {
    fetchReminders();
  });

  useEventStream("reminder.updated", () => {
    fetchReminders();
  });

  useEventStream("reminder.deleted", () => {
    fetchReminders();
  });

  useFocusEffect(
    useCallback(() => {
      mountedRef.current = true;
      fetchNotifications(1);
      fetchUnread();
      fetchReminders();
      return () => {
        mountedRef.current = false;
      };
    }, [fetchNotifications, fetchUnread, fetchReminders]),
  );

  const handleRefresh = useCallback(() => {
    setPage(1);
    fetchNotifications(1, true);
    fetchUnread();
    fetchReminders();
  }, [fetchNotifications, fetchUnread, fetchReminders]);

  const handleLoadMore = useCallback(() => {
    if (loadingMore || notifications.length >= total) return;
    setLoadingMore(true);
    fetchNotifications(page + 1);
  }, [loadingMore, notifications.length, total, page, fetchNotifications]);

  const handleMarkRead = useCallback(async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
    try {
      await markNotificationRead(id);
    } catch {
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: false } : n)),
      );
      setUnreadCount((prev) => prev + 1);
    }
  }, []);

  const handleMarkAllRead = useCallback(async () => {
    setMarkingAll(true);
    const prevNotifications = [...notifications];
    const prevUnread = unreadCount;
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
    try {
      await markAllNotificationsRead();
    } catch {
      setNotifications(prevNotifications);
      setUnreadCount(prevUnread);
    } finally {
      setMarkingAll(false);
    }
  }, [notifications, unreadCount]);

  const renderItem = useCallback(
    ({ item }: { item: NotificationItem }) => (
      <Pressable
        onPress={() => {
          if (!item.is_read) handleMarkRead(item.id);
        }}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "flex-start",
          backgroundColor: pressed ? "#f8faff" : "#ffffff",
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

        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text
              style={{
                flex: 1,
                fontSize: 14,
                fontWeight: item.is_read ? "500" : "700",
                color: item.is_read ? colors.gray[600] : "#1e293b",
              }}
              numberOfLines={1}
            >
              {item.title}
            </Text>
            <Text
              style={{ fontSize: 11, color: colors.gray[400], flexShrink: 0 }}
            >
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
              backgroundColor: "#2563eb",
              marginTop: 6,
              marginLeft: 8,
              flexShrink: 0,
            }}
          />
        )}
      </Pressable>
    ),
    [handleMarkRead, t],
  );

  const renderFooter = () => {
    if (!loadingMore) return null;
    return (
      <View style={{ paddingVertical: 20, alignItems: "center" }}>
        <ActivityIndicator size="small" color="#2563eb" />
      </View>
    );
  };

  return (
    <ScreenWrapper>
      {/* Back button row above card */}
      <Pressable
        onPress={() => router.back()}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          paddingHorizontal: 16,
          paddingTop: 8,
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <ArrowLeft size={20} color="#475569" />
        <Text style={{ fontSize: 15, color: "#475569" }}>{t("auth.back")}</Text>
      </Pressable>

      {/* Fixed header card */}
      <View
        style={{
          marginHorizontal: 16,
          marginTop: 8,
          backgroundColor: "#dbeafe",
          flexDirection: "row",
          alignItems: "center",
          paddingLeft: 20,
          paddingRight: 8,
          paddingVertical: 12,
        }}
      >
        <View style={{ flex: 1 }}>
          <Text
            style={{
              fontSize: 22,
              fontWeight: "800",
              color: "#1e3a5f",
              marginBottom: 4,
            }}
          >
            {t("notificationInbox.title")}
          </Text>
          <Text style={{ fontSize: 13, color: "#475569", lineHeight: 18 }}>
            {t("notificationInbox.subtitle")}
          </Text>
          {unreadCount > 0 && (
            <View
              style={{
                alignSelf: "flex-start",
                backgroundColor: "#2563eb",
                borderRadius: 8,
                paddingHorizontal: 8,
                paddingVertical: 2,
                marginTop: 8,
              }}
            >
              <Text
                style={{ fontSize: 11, fontWeight: "700", color: "#ffffff" }}
              >
                {unreadCount} unread
              </Text>
            </View>
          )}
        </View>
        <Image
          source={bellImage}
          style={{ width: 130, height: 130, resizeMode: "contain" }}
        />
      </View>

      {reminders.length > 0 && (
        <View
          style={{
            marginHorizontal: 16,
            marginTop: 12,
            backgroundColor: "#ffffff",
            borderRadius: 16,
            overflow: "hidden",
          }}
        >
          <Pressable
            onPress={() => setRemindersOpen((prev) => !prev)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingHorizontal: 16,
              paddingVertical: 12,
            }}
          >
            <Syringe size={18} color="#2563eb" />
            <Text
              style={{
                flex: 1,
                fontSize: 15,
                fontWeight: "700",
                color: "#1e293b",
                marginLeft: 10,
              }}
            >
              Vaccination Reminders
            </Text>
            <View
              style={{
                backgroundColor: "#2563eb",
                borderRadius: 10,
                paddingHorizontal: 8,
                paddingVertical: 2,
                marginRight: 8,
              }}
            >
              <Text
                style={{ fontSize: 11, fontWeight: "700", color: "#ffffff" }}
              >
                {reminders.length}
              </Text>
            </View>
            {remindersOpen ? (
              <ChevronDown size={18} color="#94a3b8" />
            ) : (
              <ChevronRight size={18} color="#94a3b8" />
            )}
          </Pressable>

          {remindersOpen && (
            <View style={{ paddingHorizontal: 16, paddingBottom: 12, gap: 8 }}>
              {reminders.map((r) => (
                <View
                  key={r.id}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor:
                      r.reminder_type === "missed" ? "#fef2f2" : "#f0fdf4",
                    borderRadius: 10,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                  }}
                >
                  {r.reminder_type === "missed" ? (
                    <AlertTriangle size={16} color="#dc2626" />
                  ) : (
                    <Syringe size={16} color="#059669" />
                  )}
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: "600",
                        color: "#1e293b",
                      }}
                    >
                      {r.child?.first_name ?? "Child"} —{" "}
                      {r.reminder_type === "missed"
                        ? "Missed"
                        : r.reminder_type === "upcoming"
                          ? "Upcoming"
                          : "Follow-up"}
                    </Text>
                    <Text
                      style={{
                        fontSize: 11,
                        color: colors.gray[500],
                        marginTop: 1,
                      }}
                    >
                      Due: {new Date(r.due_date).toLocaleDateString()}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      )}

      {loading && notifications.length === 0 ? (
        <View style={{ padding: 20, gap: 12 }}>
          {[1, 2, 3, 4, 5].map((i) => (
            <View
              key={i}
              style={{
                flexDirection: "row",
                alignItems: "flex-start",
                gap: 12,
              }}
            >
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: colors.gray[100],
                }}
              />
              <View style={{ flex: 1, gap: 6 }}>
                <View
                  style={{
                    width: "60%",
                    height: 14,
                    borderRadius: 7,
                    backgroundColor: colors.gray[100],
                  }}
                />
                <View
                  style={{
                    width: "90%",
                    height: 12,
                    borderRadius: 6,
                    backgroundColor: colors.gray[50],
                  }}
                />
              </View>
            </View>
          ))}
        </View>
      ) : notifications.length > 0 ? (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          ListFooterComponent={renderFooter}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.3}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingTop: 8,
            paddingBottom: 100,
            paddingHorizontal: 16,
            backgroundColor: "#ffffff",
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            marginTop: 12,
            marginHorizontal: 16,
            minHeight: 200,
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor="#2563eb"
              colors={["#2563eb"]}
            />
          }
        />
      ) : (
        <View
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 40,
            paddingBottom: 80,
          }}
        >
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
            <Syringe size={32} color={colors.gray[300]} />
          </View>
          <Text
            style={{
              fontSize: 16,
              fontWeight: "600",
              color: colors.gray[500],
              marginBottom: 6,
            }}
          >
            {t("notificationInbox.empty")}
          </Text>
          <Text
            style={{
              fontSize: 13,
              color: colors.gray[400],
              textAlign: "center",
              lineHeight: 18,
            }}
          >
            {t("notificationInbox.emptyDesc")}
          </Text>
        </View>
      )}
    </ScreenWrapper>
  );
}
