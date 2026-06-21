"use client";

import { useState } from "react";
import {
  Activity,
  Bell,
  CheckCheck,
  CheckCircle2,
  Flag,
  LayoutGrid,
  List,
  Mail,
  MoreVertical,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import {
  DateRangeFilter,
  buildPresetRange,
  type DateRange,
} from "@/components/notifications/date-range-filter";
import {
  CATEGORY_META,
  CATEGORY_ORDER,
  PRIORITY_META,
  formatNotificationDate,
} from "@/components/notifications/notification-meta";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useDeleteNotification,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationStats,
  useNotifications,
  useResolveNotification,
} from "@/hooks/use-notifications";
import { usePageHeader } from "@/hooks/use-page-header";
import { useConfirm } from "@/providers/confirm-provider";
import { getErrorMessage } from "@/lib/axios";
import { cn } from "@/lib/utils";
import type {
  ListNotificationsParams,
  Notification,
  NotificationCategory,
  NotificationPriority,
  NotificationReadFilter,
  NotificationResolvedFilter,
  NotificationSort,
} from "@/types/models";

const LIMIT = 8;

type CategoryFilter = NotificationCategory | "all";
type PriorityFilter = NotificationPriority | "all";

const SORT_LABELS: Record<NotificationSort, string> = {
  newest: "Newest First",
  oldest: "Oldest First",
  priority: "Priority",
};

// --- Small presentational helpers ---

function StatCard({
  label,
  value,
  caption,
  icon: Icon,
  tone,
  loading,
}: {
  label: string;
  value: number;
  caption: string;
  icon: typeof Bell;
  tone: "primary" | "warning" | "destructive" | "success";
  loading: boolean;
}) {
  const toneClass = {
    primary: "bg-primary/10 text-primary",
    warning: "bg-warning/10 text-warning",
    destructive: "bg-destructive/10 text-destructive",
    success: "bg-success/10 text-success",
  }[tone];
  const valueClass = {
    primary: "text-primary",
    warning: "text-warning",
    destructive: "text-destructive",
    success: "text-success",
  }[tone];

  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-5">
        <span
          className={cn(
            "flex size-12 shrink-0 items-center justify-center rounded-xl",
            toneClass,
          )}
        >
          <Icon className="size-6" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          {loading ? (
            <Skeleton className="my-1 h-7 w-12" />
          ) : (
            <p className={cn("text-3xl font-bold", valueClass)}>{value}</p>
          )}
          <p className="text-xs text-muted-foreground">{caption}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function PriorityCell({ priority }: { priority: NotificationPriority }) {
  const meta = PRIORITY_META[priority];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm font-medium", meta.textClass)}>
      <span className={cn("size-2 rounded-full", meta.dotClass)} />
      {meta.label}
    </span>
  );
}

function StatusBadge({ read }: { read: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2 py-0.5 text-xs font-medium",
        read
          ? "bg-muted text-muted-foreground"
          : "bg-primary/10 text-primary",
      )}
    >
      {read ? "Read" : "Unread"}
    </span>
  );
}

function buildPageList(current: number, total: number): (number | "…")[] {
  if (total <= 7)
    return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | "…")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("…");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("…");
  pages.push(total);
  return pages;
}

export default function NotificationsPage() {
  usePageHeader(
    "Notifications Center",
    "Stay updated with important alerts and system notifications",
  );

  // --- Filters ---
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [priority, setPriority] = useState<PriorityFilter>("all");
  const [resolved, setResolved] = useState<NotificationResolvedFilter>("all");
  const [read, setRead] = useState<NotificationReadFilter>("all");
  const [sort, setSort] = useState<NotificationSort>("newest");
  const [dateRange, setDateRange] = useState<DateRange>(() =>
    buildPresetRange("30d"),
  );
  const [page, setPage] = useState(1);
  const [view, setView] = useState<"list" | "grid">("list");

  // Any filter change returns to the first page so results stay coherent.
  const resetPage = () => setPage(1);

  const params: ListNotificationsParams = {
    page,
    limit: LIMIT,
    sort,
    ...(category !== "all" && { category }),
    ...(priority !== "all" && { priority }),
    ...(read !== "all" && { read }),
    ...(resolved !== "all" && { resolved }),
    ...(dateRange.start && { start_date: dateRange.start }),
    ...(dateRange.end && { end_date: dateRange.end }),
  };
  const statsParams = {
    ...(dateRange.start && { start_date: dateRange.start }),
    ...(dateRange.end && { end_date: dateRange.end }),
  };

  const { data, isLoading, isFetching } = useNotifications(params);
  const { data: stats, isLoading: statsLoading } =
    useNotificationStats(statsParams);

  const markAll = useMarkAllNotificationsRead();
  const markRead = useMarkNotificationRead();
  const resolve = useResolveNotification();
  const remove = useDeleteNotification();
  const confirm = useConfirm();

  const notifications = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / LIMIT));
  const rangeStart = total === 0 ? 0 : (page - 1) * LIMIT + 1;
  const rangeEnd = Math.min(page * LIMIT, total);

  const hasActiveFilters =
    category !== "all" ||
    priority !== "all" ||
    resolved !== "all" ||
    read !== "all";

  const clearFilters = () => {
    setCategory("all");
    setPriority("all");
    setResolved("all");
    setRead("all");
    resetPage();
  };

  const handleMarkAll = () => {
    if (!stats?.unread) {
      toast.info("No unread notifications");
      return;
    }
    markAll.mutate(undefined, {
      onSuccess: () => toast.success("All notifications marked as read"),
      onError: (e) => toast.error(getErrorMessage(e)),
    });
  };

  const handleMarkRead = (n: Notification) =>
    markRead.mutate(n.id, {
      onSuccess: () => toast.success("Marked as read"),
      onError: (e) => toast.error(getErrorMessage(e)),
    });

  const handleResolve = (n: Notification) =>
    resolve.mutate(n.id, {
      onSuccess: () => toast.success("Notification resolved"),
      onError: (e) => toast.error(getErrorMessage(e)),
    });

  const handleDelete = async (n: Notification) => {
    const ok = await confirm({
      title: "Delete notification",
      description: "This notification will be permanently removed.",
      confirmText: "Delete",
      variant: "destructive",
    });
    if (!ok) return;
    remove.mutate(n.id, {
      onSuccess: () => toast.success("Notification deleted"),
      onError: (e) => toast.error(getErrorMessage(e)),
    });
  };

  const categoryCounts = stats?.categories;

  return (
    <div className="space-y-6">
      {/* Action bar */}
      <div className="flex flex-wrap items-center justify-end gap-3">
        <DateRangeFilter
          value={dateRange}
          onChange={(r) => {
            setDateRange(r);
            resetPage();
          }}
        />
        <Button
          variant="outline"
          size="lg"
          onClick={handleMarkAll}
          disabled={markAll.isPending}
        >
          <CheckCheck className="size-4" />
          Mark all as read
        </Button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Notifications"
          value={stats?.total ?? 0}
          caption="In selected range"
          icon={Bell}
          tone="primary"
          loading={statsLoading}
        />
        <StatCard
          label="Unread"
          value={stats?.unread ?? 0}
          caption="Needs attention"
          icon={Mail}
          tone="warning"
          loading={statsLoading}
        />
        <StatCard
          label="High Priority"
          value={stats?.high_priority ?? 0}
          caption="Urgent alerts"
          icon={Flag}
          tone="destructive"
          loading={statsLoading}
        />
        <StatCard
          label="Resolved"
          value={stats?.resolved ?? 0}
          caption="Handled"
          icon={CheckCircle2}
          tone="success"
          loading={statsLoading}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* ---------- Sidebar: categories + filters ---------- */}
        <div className="space-y-6 lg:col-span-1">
          <Card>
            <CardContent className="space-y-4 p-4">
              <p className="text-sm font-semibold text-foreground">
                Notification Categories
              </p>
              <ul className="space-y-1">
                <CategoryItem
                  label="All Notifications"
                  count={categoryCounts?.all}
                  active={category === "all"}
                  onClick={() => {
                    setCategory("all");
                    resetPage();
                  }}
                  iconClass="bg-primary/10 text-primary"
                  icon={Bell}
                />
                {CATEGORY_ORDER.map((key) => {
                  const meta = CATEGORY_META[key];
                  return (
                    <CategoryItem
                      key={key}
                      label={meta.label}
                      count={categoryCounts?.[key]}
                      active={category === key}
                      onClick={() => {
                        setCategory(key);
                        resetPage();
                      }}
                      iconClass={meta.iconClass}
                      icon={meta.icon}
                    />
                  );
                })}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-4 p-4">
              <p className="text-sm font-semibold text-foreground">Filters</p>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Priority
                </label>
                <Select
                  value={priority}
                  onValueChange={(v) => {
                    setPriority(v as PriorityFilter);
                    resetPage();
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Priorities</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Status
                </label>
                <Select
                  value={resolved}
                  onValueChange={(v) => {
                    setResolved(v as NotificationResolvedFilter);
                    resetPage();
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="unresolved">Unresolved</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Read Status
                </label>
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
                  {(["all", "unread", "read"] as const).map((opt) => (
                    <button
                      key={opt}
                      onClick={() => {
                        setRead(opt);
                        resetPage();
                      }}
                      className={cn(
                        "rounded-md py-1.5 text-xs font-medium capitalize transition-colors",
                        read === opt
                          ? "bg-card text-foreground shadow-sm ring-1 ring-foreground/10"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <Button
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={clearFilters}
                disabled={!hasActiveFilters}
              >
                <RotateCcw className="size-3.5" />
                Clear Filters
              </Button>
            </CardContent>
          </Card>

          <SystemStatusCard />
        </div>

        {/* ---------- Feed ---------- */}
        <Card className="lg:col-span-3">
          <CardContent className="space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-foreground">
                Notification Feed
              </h2>
              <div className="flex items-center gap-2">
                <span className="hidden text-sm text-muted-foreground sm:inline">
                  Sort by:
                </span>
                <Select
                  value={sort}
                  onValueChange={(v) => {
                    setSort(v as NotificationSort);
                    resetPage();
                  }}
                >
                  <SelectTrigger size="sm" className="w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(SORT_LABELS) as NotificationSort[]).map((s) => (
                      <SelectItem key={s} value={s}>
                        {SORT_LABELS[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="flex items-center rounded-lg border border-border p-0.5">
                  <button
                    onClick={() => setView("list")}
                    aria-label="List view"
                    className={cn(
                      "flex size-7 items-center justify-center rounded-md transition-colors",
                      view === "list"
                        ? "bg-muted text-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <List className="size-4" />
                  </button>
                  <button
                    onClick={() => setView("grid")}
                    aria-label="Grid view"
                    className={cn(
                      "flex size-7 items-center justify-center rounded-md transition-colors",
                      view === "grid"
                        ? "bg-muted text-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <LayoutGrid className="size-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Body */}
            {isLoading ? (
              <FeedSkeleton />
            ) : notifications.length === 0 ? (
              <EmptyState />
            ) : view === "list" ? (
              <ListView
                notifications={notifications}
                onMarkRead={handleMarkRead}
                onResolve={handleResolve}
                onDelete={handleDelete}
              />
            ) : (
              <GridView
                notifications={notifications}
                onMarkRead={handleMarkRead}
                onResolve={handleResolve}
                onDelete={handleDelete}
              />
            )}

            {/* Footer */}
            {total > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <p className="text-sm text-muted-foreground">
                  Showing {rangeStart} to {rangeEnd} of {total} notifications
                  {isFetching ? " · updating…" : ""}
                </p>
                <div className="flex items-center gap-1">
                  <PagerButton
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    ‹
                  </PagerButton>
                  {buildPageList(page, totalPages).map((p, i) =>
                    p === "…" ? (
                      <span
                        key={`gap-${i}`}
                        className="px-1 text-sm text-muted-foreground"
                      >
                        …
                      </span>
                    ) : (
                      <PagerButton
                        key={p}
                        active={p === page}
                        onClick={() => setPage(p)}
                      >
                        {p}
                      </PagerButton>
                    ),
                  )}
                  <PagerButton
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    ›
                  </PagerButton>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// --- System status panel ---

const SYSTEM_SERVICES: { label: string; status: string; tone: "success" | "warning" }[] = [
  { label: "Notification Service", status: "Operational", tone: "success" },
  { label: "Alert Engine", status: "Operational", tone: "success" },
  { label: "Data Sync", status: "Operational", tone: "success" },
  { label: "Push Delivery", status: "Degraded", tone: "warning" },
];

function SystemStatusCard() {
  return (
    <Card>
      <CardContent className="space-y-4 p-4">
        <div className="flex items-center gap-2">
          <Activity className="size-4 text-muted-foreground" />
          <p className="text-sm font-semibold text-foreground">System Status</p>
        </div>
        <ul className="space-y-2.5">
          {SYSTEM_SERVICES.map((s) => (
            <li key={s.label} className="flex items-center justify-between gap-2">
              <span className="text-sm text-foreground">{s.label}</span>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 text-xs font-medium",
                  s.tone === "success" ? "text-success" : "text-warning",
                )}
              >
                <span
                  className={cn(
                    "size-2 rounded-full",
                    s.tone === "success" ? "bg-success" : "bg-warning",
                  )}
                />
                {s.status}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

// --- Sidebar category row ---

function CategoryItem({
  label,
  count,
  active,
  onClick,
  iconClass,
  icon: Icon,
}: {
  label: string;
  count?: number;
  active: boolean;
  onClick: () => void;
  iconClass: string;
  icon: typeof Bell;
}) {
  return (
    <li>
      <button
        onClick={onClick}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
          active
            ? "bg-primary/10 font-medium text-primary"
            : "text-foreground hover:bg-muted",
        )}
      >
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-lg",
            iconClass,
          )}
        >
          <Icon className="size-4" />
        </span>
        <span className="flex-1 truncate">{label}</span>
        {typeof count === "number" ? (
          <span
            className={cn(
              "shrink-0 text-xs font-semibold",
              active ? "text-primary" : "text-muted-foreground",
            )}
          >
            {count}
          </span>
        ) : null}
      </button>
    </li>
  );
}

// --- Row actions menu ---

function RowActions({
  notification,
  onMarkRead,
  onResolve,
  onDelete,
}: {
  notification: Notification;
  onMarkRead: (n: Notification) => void;
  onResolve: (n: Notification) => void;
  onDelete: (n: Notification) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="Notification actions">
          <MoreVertical className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        {!notification.is_read ? (
          <DropdownMenuItem onSelect={() => onMarkRead(notification)}>
            <CheckCheck className="size-4" />
            Mark as read
          </DropdownMenuItem>
        ) : null}
        {!notification.is_resolved ? (
          <DropdownMenuItem onSelect={() => onResolve(notification)}>
            <CheckCircle2 className="size-4" />
            Mark as resolved
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => onDelete(notification)}
        >
          <Trash2 className="size-4" />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// --- List (table) view ---

function ListView({
  notifications,
  onMarkRead,
  onResolve,
  onDelete,
}: {
  notifications: Notification[];
  onMarkRead: (n: Notification) => void;
  onResolve: (n: Notification) => void;
  onDelete: (n: Notification) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs font-medium text-muted-foreground">
            <th className="px-3 py-2.5 font-medium">Notification</th>
            <th className="px-3 py-2.5 font-medium">Category</th>
            <th className="px-3 py-2.5 font-medium">Priority</th>
            <th className="px-3 py-2.5 font-medium">Status</th>
            <th className="px-3 py-2.5 font-medium">Date &amp; Time</th>
            <th className="px-3 py-2.5 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {notifications.map((n) => {
            const meta = CATEGORY_META[n.category];
            const Icon = meta.icon;
            const { date, time } = formatNotificationDate(n.created_at);
            return (
              <tr
                key={n.id}
                className={cn(
                  "border-b border-border/60 transition-colors hover:bg-muted/40",
                  !n.is_read && "bg-primary/[0.02]",
                )}
              >
                <td className="px-3 py-3">
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-full",
                        meta.iconClass,
                      )}
                    >
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0 max-w-sm">
                      <p className="font-medium text-foreground">{n.title}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {n.body}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3">
                  <span
                    className={cn(
                      "inline-flex rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
                      meta.badgeClass,
                    )}
                  >
                    {meta.label}
                  </span>
                </td>
                <td className="px-3 py-3">
                  <PriorityCell priority={n.priority} />
                </td>
                <td className="px-3 py-3">
                  <StatusBadge read={n.is_read} />
                </td>
                <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">
                  <p className="text-foreground">{date}</p>
                  <p className="text-xs">{time}</p>
                </td>
                <td className="px-3 py-3 text-right">
                  <RowActions
                    notification={n}
                    onMarkRead={onMarkRead}
                    onResolve={onResolve}
                    onDelete={onDelete}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// --- Grid (card) view ---

function GridView({
  notifications,
  onMarkRead,
  onResolve,
  onDelete,
}: {
  notifications: Notification[];
  onMarkRead: (n: Notification) => void;
  onResolve: (n: Notification) => void;
  onDelete: (n: Notification) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {notifications.map((n) => {
        const meta = CATEGORY_META[n.category];
        const Icon = meta.icon;
        const { date, time } = formatNotificationDate(n.created_at);
        return (
          <div
            key={n.id}
            className={cn(
              "flex flex-col gap-3 rounded-xl border border-border p-4 transition-colors hover:bg-muted/40",
              !n.is_read && "bg-primary/[0.02]",
            )}
          >
            <div className="flex items-start gap-3">
              <span
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-full",
                  meta.iconClass,
                )}
              >
                <Icon className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-foreground">{n.title}</p>
                <p className="text-xs text-muted-foreground">{n.body}</p>
              </div>
              <RowActions
                notification={n}
                onMarkRead={onMarkRead}
                onResolve={onResolve}
                onDelete={onDelete}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "inline-flex rounded-full px-2 py-0.5 text-xs font-medium",
                  meta.badgeClass,
                )}
              >
                {meta.label}
              </span>
              <PriorityCell priority={n.priority} />
              <StatusBadge read={n.is_read} />
              <span className="ml-auto text-xs text-muted-foreground">
                {date} · {time}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// --- States ---

function FeedSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 py-3">
          <Skeleton className="size-9 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-2/3" />
          </div>
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Bell className="size-6" />
      </span>
      <div>
        <p className="font-medium text-foreground">No notifications found</p>
        <p className="text-sm text-muted-foreground">
          Try adjusting your filters or date range.
        </p>
      </div>
    </div>
  );
}

function PagerButton({
  children,
  active,
  disabled,
  onClick,
}: {
  children: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex h-8 min-w-8 items-center justify-center rounded-lg border px-2 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-40",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border text-foreground hover:bg-muted",
      )}
    >
      {children}
    </button>
  );
}
