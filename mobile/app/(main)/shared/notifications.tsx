import { useState, useCallback, useRef, useEffect } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Image,
  Modal,
} from "react-native";
import { useTranslation } from "react-i18next";
import { router, useFocusEffect } from "expo-router";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Syringe,
  AlertTriangle,
  BookOpen,
  Megaphone,
  X,
  Calendar,
  Hash,
  Clock,
  User,
  Trash2,
} from "lucide-react-native";
import { ScreenWrapper } from "@/components/layout";
import { useBottomSpacing } from "@/hooks/useBottomSpacing";
import { colors } from "@/constants/theme";
import { useAuthStore } from "@/store/authStore";
import { useEventStream } from "@/hooks/useEventStream";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  getUnreadCount,
} from "@/api/notifications";
import { getMyReminders } from "@/api/reminders";
import { getVaccines } from "@/api/schedules";
import type { NotificationItem } from "@/api/notifications";
import type { ReminderItem } from "@/api/reminders";
import type { Vaccine } from "@/api/schedules";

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

function getReminderIcon(reminder: ReminderItem): React.ReactNode {
  if (reminder.reminder_type === "missed") {
    return <AlertTriangle size={20} color="#dc2626" />;
  }
  if (reminder.reminder_type === "follow_up") {
    return <Calendar size={20} color="#2563eb" />;
  }
  return <Syringe size={20} color="#059669" />;
}

function getReminderIconBg(reminder: ReminderItem): string {
  if (reminder.reminder_type === "missed") return "#fef2f2";
  if (reminder.reminder_type === "follow_up") return "#eff6ff";
  return "#f0fdf4";
}

function getReminderTitle(reminder: ReminderItem): string {
  const childName = [reminder.child?.first_name, reminder.child?.last_name]
    .filter(Boolean)
    .join(" ") || "Child";
  const typeLabel =
    reminder.reminder_type === "missed"
      ? "Missed vaccination"
      : reminder.reminder_type === "upcoming"
        ? "Upcoming vaccination"
        : "Follow-up reminder";
  return `${childName} — ${typeLabel}`;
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

type GroupKey = "today" | "this_week" | "older";

function getGroupKey(dateStr: string): GroupKey {
  const date = new Date(dateStr);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayOfWeek = now.getDay();
  const diff = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const startOfWeek = new Date(startOfToday);
  startOfWeek.setDate(startOfWeek.getDate() - diff);

  if (date >= startOfToday) return "today";
  if (date >= startOfWeek) return "this_week";
  return "older";
}

const GROUP_LABELS: Record<GroupKey, string> = {
  today: "Today",
  this_week: "Earlier this week",
  older: "Older",
};

const GROUP_ORDER: GroupKey[] = ["today", "this_week", "older"];

const REMINDERS_INITIAL_LIMIT = 5;

function formatOverdue(days: number): string {
  const years = Math.floor(days / 365);
  const months = Math.floor((days % 365) / 30);
  const remainingDays = days % 30;
  const parts: string[] = [];
  if (years > 0) parts.push(`${years}Y`);
  if (months > 0) parts.push(`${months}M`);
  if (remainingDays > 0 || parts.length === 0) parts.push(`${remainingDays}D`);
  return parts.join(" ");
}

function DetailRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 }}>
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: 10,
          backgroundColor: colors.gray[100],
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {icon}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 11, fontWeight: "600", color: colors.gray[400], marginBottom: 1 }}>
          {label}
        </Text>
        <Text style={{ fontSize: 14, fontWeight: "600", color: "#1e293b" }}>
          {value}
        </Text>
      </View>
    </View>
  );
}

export default function NotificationsScreen() {
  const { t } = useTranslation();
  const { bottomInset } = useBottomSpacing();
  const profileId = useAuthStore((s) => s.profile?.id);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [activeTab, setActiveTab] = useState<"reminders" | "notifications">("notifications");
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [remindersLimit, setRemindersLimit] = useState(REMINDERS_INITIAL_LIMIT);
  const [markingAll, setMarkingAll] = useState(false);
  const [vaccineMap, setVaccineMap] = useState<Map<string, string>>(new Map());
  const mountedRef = useRef(true);

  const [detailNotif, setDetailNotif] = useState<NotificationItem | null>(null);
  const [detailReminder, setDetailReminder] = useState<ReminderItem | null>(null);

  const [groupCollapsed, setGroupCollapsed] = useState<Record<GroupKey, boolean>>({
    today: false,
    this_week: false,
    older: false,
  });

  const toggleGroup = useCallback((key: GroupKey) => {
    setGroupCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  useEffect(() => {
    getVaccines()
      .then((res) => {
        const body = res.data;
        if (!body.success) return;
        const list = body.data;
        const map = new Map<string, string>();
        for (const v of list) {
          map.set(v.id, v.name);
        }
        setVaccineMap(map);
      })
      .catch(() => {});
  }, []);

  const fetchNotifications = useCallback(
    async (pageNum: number, isRefresh = false) => {
      if (!profileId) return;
      try {
        if (isRefresh) setRefreshing(true);
        else if (pageNum === 1) setLoading(true);

        const res = await getNotifications(pageNum, 10);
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

  const handleLoadMoreNotifs = useCallback(() => {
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

  const handleNotifPress = useCallback(
    (item: NotificationItem) => {
      setDetailNotif(item);
      if (!item.is_read) handleMarkRead(item.id);
    },
    [handleMarkRead],
  );

  const handleDeleteNotif = useCallback(
    async (item: NotificationItem) => {
      setDetailNotif(null);
      const prev = notifications;
      const prevTotal = total;
      const prevUnread = unreadCount;
      setNotifications((list) => list.filter((n) => n.id !== item.id));
      setTotal((tot) => Math.max(0, tot - 1));
      if (!item.is_read) setUnreadCount((c) => Math.max(0, c - 1));
      try {
        await deleteNotification(item.id);
      } catch {
        // Restore on failure so the user never silently loses a notification.
        setNotifications(prev);
        setTotal(prevTotal);
        setUnreadCount(prevUnread);
      }
    },
    [notifications, total, unreadCount],
  );

  const handleReminderPress = useCallback((item: ReminderItem) => {
    setDetailReminder(item);
  }, []);

  const groupedNotifs = (() => {
    const groups: Record<GroupKey, NotificationItem[]> = {
      today: [],
      this_week: [],
      older: [],
    };
    for (const n of notifications) {
      const key = getGroupKey(n.created_at);
      groups[key].push(n);
    }
    return groups;
  })();

  const showReminders = reminders.slice(0, remindersLimit);
  const hasMoreReminders = remindersLimit < reminders.length;

  const notifData = detailNotif?.data ?? {};
  const reminderType = typeof notifData.reminder_type === "string" ? notifData.reminder_type : null;
  const vaccineId = typeof notifData.vaccine_id === "string" ? notifData.vaccine_id : null;
  const vaccineName = vaccineId ? vaccineMap.get(vaccineId) ?? null : null;
  const doseNumber = typeof notifData.dose_number === "number" ? notifData.dose_number : null;
  const daysOverdue = typeof notifData.days_overdue === "number" ? notifData.days_overdue : null;
  const dueDate = typeof notifData.due_date === "string" ? notifData.due_date : null;
  const notifChildId = typeof notifData.child_id === "string" ? notifData.child_id : null;
  const reminderPayload = detailReminder?.payload ?? {};
  const reminderVaccineId =
    detailReminder?.vaccine_id ??
    (typeof reminderPayload.vaccine_id === "string" ? reminderPayload.vaccine_id : null);
  const reminderVaccineName = reminderVaccineId ? vaccineMap.get(reminderVaccineId) ?? null : null;
  const reminderDoseNumber =
    typeof reminderPayload.dose_number === "number" ? reminderPayload.dose_number : null;
  const reminderDaysOverdue =
    typeof reminderPayload.days_overdue === "number" ? reminderPayload.days_overdue : null;

  return (
    <ScreenWrapper>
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
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8 }}>
            {unreadCount > 0 && (
              <View
                style={{
                  backgroundColor: "#2563eb",
                  borderRadius: 8,
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                }}
              >
                <Text
                  style={{ fontSize: 11, fontWeight: "700", color: "#ffffff" }}
                >
                  {unreadCount} unread
                </Text>
              </View>
            )}
            {unreadCount > 0 && (
              <Pressable
                onPress={handleMarkAllRead}
                disabled={markingAll}
                style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
              >
                {markingAll ? (
                  <ActivityIndicator size="small" color="#2563eb" />
                ) : (
                  <Text style={{ fontSize: 12, fontWeight: "600", color: "#2563eb" }}>
                    Mark all as read
                  </Text>
                )}
              </Pressable>
            )}
          </View>
        </View>
        <Image
          source={bellImage}
          style={{ width: 130, height: 130, resizeMode: "contain" }}
        />
      </View>

      <View
        style={{
          flexDirection: "row",
          marginHorizontal: 16,
          marginTop: 12,
          backgroundColor: colors.gray[100],
          borderRadius: 12,
          padding: 3,
        }}
      >
        <Pressable
          onPress={() => setActiveTab("reminders")}
          style={{
            flex: 1,
            paddingVertical: 8,
            borderRadius: 10,
            backgroundColor: activeTab === "reminders" ? "#ffffff" : "transparent",
            alignItems: "center",
            shadowColor: activeTab === "reminders" ? "#000" : "transparent",
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.08,
            shadowRadius: 3,
            elevation: activeTab === "reminders" ? 2 : 0,
          }}
        >
          <Text
            style={{
              fontSize: 13,
              fontWeight: "700",
              color: activeTab === "reminders" ? "#2563eb" : colors.gray[500],
            }}
          >
            Reminders{reminders.length > 0 ? ` (${reminders.length})` : ""}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setActiveTab("notifications")}
          style={{
            flex: 1,
            paddingVertical: 8,
            borderRadius: 10,
            backgroundColor: activeTab === "notifications" ? "#ffffff" : "transparent",
            alignItems: "center",
            shadowColor: activeTab === "notifications" ? "#000" : "transparent",
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.08,
            shadowRadius: 3,
            elevation: activeTab === "notifications" ? 2 : 0,
          }}
        >
          <Text
            style={{
              fontSize: 13,
              fontWeight: "700",
              color: activeTab === "notifications" ? "#2563eb" : colors.gray[500],
            }}
          >
            Notifications
          </Text>
        </Pressable>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#2563eb"
            colors={["#2563eb"]}
          />
        }
      >
        {activeTab === "reminders" ? (
          <View
            style={{
              marginTop: 12,
              marginHorizontal: 16,
              backgroundColor: "#ffffff",
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              paddingTop: 16,
              paddingBottom: 24,
              paddingHorizontal: 16,
            }}
          >
            {reminders.length > 0 ? (
              <View style={{ gap: 8 }}>
                {showReminders.map((r) => (
                  <Pressable
                    key={r.id}
                    onPress={() => handleReminderPress(r)}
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
                  </Pressable>
                ))}
                {hasMoreReminders && (
                  <Pressable
                    onPress={() =>
                      setRemindersLimit(
                        remindersLimit === REMINDERS_INITIAL_LIMIT
                          ? reminders.length
                          : REMINDERS_INITIAL_LIMIT,
                      )
                    }
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 4,
                      paddingVertical: 10,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: "600",
                        color: "#2563eb",
                      }}
                    >
                      {remindersLimit === REMINDERS_INITIAL_LIMIT
                        ? `Show all ${reminders.length}`
                        : "Show less"}
                    </Text>
                    {remindersLimit === REMINDERS_INITIAL_LIMIT ? (
                      <ChevronDown size={14} color="#2563eb" />
                    ) : (
                      <ChevronUp size={14} color="#2563eb" />
                    )}
                  </Pressable>
                )}
              </View>
            ) : (
              <View style={{ alignItems: "center", paddingVertical: 40 }}>
                <Syringe size={32} color={colors.gray[300]} />
                <Text style={{ fontSize: 15, color: colors.gray[400], marginTop: 12 }}>
                  No reminders
                </Text>
              </View>
            )}
          </View>
        ) : loading && notifications.length === 0 ? (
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
        ) : (
          <View
            style={{
              marginTop: 12,
              marginHorizontal: 16,
              backgroundColor: "#ffffff",
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              paddingTop: 8,
              paddingBottom: 24,
              paddingHorizontal: 16,
            }}
          >
            {notifications.length > 0 ? (
              <>
                {GROUP_ORDER.map((key) => {
                  const items = groupedNotifs[key];
                  if (items.length === 0) return null;
                  const collapsed = groupCollapsed[key];

                  return (
                    <View key={key} style={{ marginBottom: 12 }}>
                      <Pressable
                        onPress={() => toggleGroup(key)}
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          justifyContent: "space-between",
                          paddingVertical: 8,
                        }}
                      >
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                          <Text
                            style={{
                              fontSize: 13,
                              fontWeight: "700",
                              color: colors.gray[500],
                              textTransform: "uppercase",
                              letterSpacing: 0.5,
                            }}
                          >
                            {GROUP_LABELS[key]}
                          </Text>
                          <View
                            style={{
                              backgroundColor: colors.gray[200],
                              borderRadius: 8,
                              paddingHorizontal: 6,
                              paddingVertical: 1,
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 11,
                                fontWeight: "700",
                                color: colors.gray[600],
                              }}
                            >
                              {items.length}
                            </Text>
                          </View>
                        </View>
                        {collapsed ? (
                          <ChevronDown size={16} color={colors.gray[400]} />
                        ) : (
                          <ChevronUp size={16} color={colors.gray[400]} />
                        )}
                      </Pressable>
                      {!collapsed && (
                        <View>
                          {items.map((item) => (
                            <Pressable
                              key={item.id}
                              onPress={() => handleNotifPress(item)}
                              style={({ pressed }) => ({
                                flexDirection: "row",
                                alignItems: "flex-start",
                                backgroundColor: pressed ? "#f8faff" : "#ffffff",
                                paddingVertical: 14,
                                paddingHorizontal: 0,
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
                          ))}
                        </View>
                      )}
                    </View>
                  );
                })}

                {loadingMore && (
                  <View style={{ paddingVertical: 20, alignItems: "center" }}>
                    <ActivityIndicator size="small" color="#2563eb" />
                  </View>
                )}

                {notifications.length < total && !loadingMore && (
                  <Pressable
                    onPress={handleLoadMoreNotifs}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                      paddingVertical: 14,
                      marginTop: 4,
                    }}
                  >
                    <Text
                      style={{ fontSize: 14, fontWeight: "600", color: "#2563eb" }}
                    >
                      Load more
                    </Text>
                    <ChevronDown size={16} color="#2563eb" />
                  </Pressable>
                )}
              </>
            ) : (
              <View
                style={{
                  alignItems: "center",
                  justifyContent: "center",
                  paddingHorizontal: 40,
                  paddingVertical: 60,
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
        </View>
      )}
      </ScrollView>

      <Modal
        visible={!!detailNotif}
        transparent
        animationType="slide"
        onRequestClose={() => setDetailNotif(null)}
      >
        <Pressable
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.4)" }}
          onPress={() => setDetailNotif(null)}
        >
          <Pressable
            onPress={() => {}}
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              backgroundColor: "#ffffff",
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              paddingTop: 12,
              paddingBottom: bottomInset + 24,
              paddingHorizontal: 20,
              maxHeight: "80%",
            }}
          >
            <View
              style={{
                width: 40,
                height: 4,
                borderRadius: 2,
                backgroundColor: colors.gray[300],
                alignSelf: "center",
                marginBottom: 16,
              }}
            />

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 14, marginBottom: 16 }}>
                <View
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    backgroundColor: detailNotif ? getIconBg(detailNotif) : "#f5f3ff",
                    alignItems: "center",
                    justifyContent: "center",
                    marginTop: 2,
                  }}
                >
                  {detailNotif && getIcon(detailNotif)}
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 17,
                        fontWeight: "700",
                        color: "#1e293b",
                        marginBottom: 2,
                      }}
                    >
                      {detailNotif?.title}
                    </Text>
                    <Pressable
                      onPress={() => detailNotif && handleDeleteNotif(detailNotif)}
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: "#fef2f2",
                        alignItems: "center",
                        justifyContent: "center",
                        marginLeft: 8,
                      }}
                    >
                      <Trash2 size={18} color="#dc2626" />
                    </Pressable>
                    <Pressable
                      onPress={() => setDetailNotif(null)}
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: colors.gray[100],
                        alignItems: "center",
                        justifyContent: "center",
                        marginLeft: 8,
                      }}
                    >
                      <X size={18} color={colors.gray[500]} />
                    </Pressable>
                  </View>
                  <Text style={{ fontSize: 12, color: colors.gray[400], marginTop: 2 }}>
                    {detailNotif && timeAgo(detailNotif.created_at, t)}
                  </Text>
                </View>
              </View>

              <View
                style={{
                  backgroundColor: colors.gray[50],
                  borderRadius: 14,
                  padding: 16,
                  marginBottom: 16,
                }}
              >
                {reminderType === "missed" && (
                  <>
                    {vaccineName && (
                      <DetailRow icon={<Syringe size={16} color="#2563eb" />} label="Vaccine" value={vaccineName} />
                    )}
                    {doseNumber !== null && (
                      <DetailRow icon={<Hash size={16} color="#2563eb" />} label="Dose Number" value={`Dose ${doseNumber}`} />
                    )}
                    {daysOverdue !== null && (
                      <DetailRow icon={<Clock size={16} color="#dc2626" />} label="Overdue" value={formatOverdue(daysOverdue)} />
                    )}
                  </>
                )}

                {reminderType === "upcoming" && (
                  <>
                    {vaccineName && (
                      <DetailRow icon={<Syringe size={16} color="#2563eb" />} label="Vaccine" value={vaccineName} />
                    )}
                    {doseNumber !== null && (
                      <DetailRow icon={<Hash size={16} color="#2563eb" />} label="Dose Number" value={`Dose ${doseNumber}`} />
                    )}
                  </>
                )}

                {reminderType === "follow_up" && (
                  <>
                    {dueDate && (
                      <DetailRow icon={<Calendar size={16} color="#2563eb" />} label="Follow-up Date" value={new Date(dueDate).toLocaleDateString()} />
                    )}
                    {notifChildId && (
                      <DetailRow icon={<User size={16} color="#2563eb" />} label="Child ID" value={notifChildId} />
                    )}
                  </>
                )}

                {(!reminderType || (reminderType !== "missed" && reminderType !== "upcoming" && reminderType !== "follow_up")) && (
                  <>
                    {vaccineName && (
                      <DetailRow icon={<Syringe size={16} color="#2563eb" />} label="Vaccine" value={vaccineName} />
                    )}
                    {doseNumber !== null && (
                      <DetailRow icon={<Hash size={16} color="#2563eb" />} label="Dose Number" value={`Dose ${doseNumber}`} />
                    )}
                    {daysOverdue !== null && (
                      <DetailRow icon={<Clock size={16} color="#dc2626" />} label="Overdue" value={formatOverdue(daysOverdue)} />
                    )}
                  </>
                )}
              </View>

              <Text
                style={{
                  fontSize: 15,
                  color: colors.gray[600],
                  lineHeight: 22,
                }}
              >
                {detailNotif?.body}
              </Text>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={!!detailReminder}
        transparent
        animationType="slide"
        onRequestClose={() => setDetailReminder(null)}
      >
        <Pressable
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.4)" }}
          onPress={() => setDetailReminder(null)}
        >
          <Pressable
            onPress={() => {}}
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              backgroundColor: "#ffffff",
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              paddingTop: 12,
              paddingBottom: bottomInset + 24,
              paddingHorizontal: 20,
              maxHeight: "80%",
            }}
          >
            <View
              style={{
                width: 40,
                height: 4,
                borderRadius: 2,
                backgroundColor: colors.gray[300],
                alignSelf: "center",
                marginBottom: 16,
              }}
            />

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 14, marginBottom: 16 }}>
                <View
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    backgroundColor: detailReminder ? getReminderIconBg(detailReminder) : "#eff6ff",
                    alignItems: "center",
                    justifyContent: "center",
                    marginTop: 2,
                  }}
                >
                  {detailReminder && getReminderIcon(detailReminder)}
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 17,
                        fontWeight: "700",
                        color: "#1e293b",
                        marginBottom: 2,
                      }}
                    >
                      {detailReminder ? getReminderTitle(detailReminder) : ""}
                    </Text>
                    <Pressable
                      onPress={() => setDetailReminder(null)}
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: colors.gray[100],
                        alignItems: "center",
                        justifyContent: "center",
                        marginLeft: 8,
                      }}
                    >
                      <X size={18} color={colors.gray[500]} />
                    </Pressable>
                  </View>
                  <Text style={{ fontSize: 12, color: colors.gray[400], marginTop: 2 }}>
                    {detailReminder ? timeAgo(detailReminder.created_at, t) : ""}
                  </Text>
                </View>
              </View>

              <View
                style={{
                  backgroundColor: colors.gray[50],
                  borderRadius: 14,
                  padding: 16,
                  marginBottom: 16,
                }}
              >
                {reminderVaccineName && (
                  <DetailRow icon={<Syringe size={16} color="#2563eb" />} label="Vaccine" value={reminderVaccineName} />
                )}
                {reminderDoseNumber !== null && (
                  <DetailRow icon={<Hash size={16} color="#2563eb" />} label="Dose Number" value={`Dose ${reminderDoseNumber}`} />
                )}
                {detailReminder?.due_date && (
                  <DetailRow icon={<Calendar size={16} color="#2563eb" />} label="Due Date" value={new Date(detailReminder.due_date).toLocaleDateString()} />
                )}
                {reminderDaysOverdue !== null && (
                  <DetailRow icon={<Clock size={16} color="#dc2626" />} label="Overdue" value={formatOverdue(reminderDaysOverdue)} />
                )}
              </View>

              <Text
                style={{
                  fontSize: 15,
                  color: colors.gray[600],
                  lineHeight: 22,
                }}
              >
                {detailReminder?.reminder_type === "missed"
                  ? "This vaccination is overdue. Please contact your nearest clinic or health extension worker to arrange the missed dose."
                  : detailReminder?.reminder_type === "upcoming"
                    ? "This vaccination is coming up. Keep the appointment date visible and bring the child's immunization card to the clinic."
                    : "A follow-up visit is scheduled for this child. Please review the date and prepare any questions for the health worker."}
              </Text>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenWrapper>
  );
}
