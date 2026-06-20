"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Download,
  Eye,
  Flag,
  MessageSquare,
  MoreVertical,
  RotateCcw,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";

import {
  DateRangeFilter,
  buildPresetRange,
  type DateRange,
} from "@/components/notifications/date-range-filter";
import {
  FEEDBACK_CATEGORIES,
  PRIORITY_META,
  STATUS_META,
  categoryBadgeClass,
  formatFeedbackDate,
} from "@/components/feedback/feedback-meta";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useDeleteFeedback, useFeedbackList, useFeedbackStats } from "@/hooks/use-feedback";
import { usePageHeader } from "@/hooks/use-page-header";
import { getErrorMessage } from "@/lib/axios";
import { cn } from "@/lib/utils";
import type {
  FeedbackListItem,
  FeedbackPriority,
  FeedbackStatus,
  ListFeedbackParams,
} from "@/types/models";

const LIMIT = 10;

type StatusFilter = FeedbackStatus | "all";
type PriorityFilter = FeedbackPriority | "all";

function initials(name?: string | null) {
  if (!name) return "?";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

// --- Stat card --------------------------------------------------------------

function StatCard({
  label,
  value,
  icon: Icon,
  tone,
  trend,
  loading,
}: {
  label: string;
  value: number;
  icon: typeof Flag;
  tone: "primary" | "success" | "warning" | "destructive";
  trend: number | null | undefined;
  loading: boolean;
}) {
  const toneClass = {
    primary: "bg-primary/10 text-primary",
    success: "bg-success/10 text-success",
    warning: "bg-warning/10 text-warning",
    destructive: "bg-destructive/10 text-destructive",
  }[tone];
  const valueClass = {
    primary: "text-primary",
    success: "text-success",
    warning: "text-warning",
    destructive: "text-destructive",
  }[tone];

  const up = typeof trend === "number" && trend >= 0;
  const TrendIcon = up ? TrendingUp : TrendingDown;

  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-3 p-5">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          {loading ? (
            <Skeleton className="my-1 h-8 w-16" />
          ) : (
            <p className={cn("text-3xl font-bold", valueClass)}>
              {value.toLocaleString()}
            </p>
          )}
          {typeof trend === "number" ? (
            <span
              className={cn(
                "mt-1 inline-flex items-center gap-1 text-xs font-medium",
                up ? "text-success" : "text-destructive",
              )}
            >
              <TrendIcon className="size-3.5" />
              {Math.abs(trend)}% vs prev. period
            </span>
          ) : (
            <span className="mt-1 inline-block text-xs text-muted-foreground">
              In selected range
            </span>
          )}
        </div>
        <span
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-xl",
            toneClass,
          )}
        >
          <Icon className="size-5" />
        </span>
      </CardContent>
    </Card>
  );
}

// --- Badges -----------------------------------------------------------------

function StatusBadge({ status }: { status: FeedbackStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        meta.badgeClass,
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.dotClass)} />
      {meta.label}
    </span>
  );
}

function PriorityBadge({ priority }: { priority: FeedbackPriority }) {
  const meta = PRIORITY_META[priority];
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2 py-0.5 text-xs font-medium",
        meta.badgeClass,
      )}
    >
      {meta.label}
    </span>
  );
}

function buildPageList(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | "…")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("…");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("…");
  pages.push(total);
  return pages;
}

export default function FeedbackManagementPage() {
  usePageHeader(
    "Feedback Management",
    "View, manage and respond to feedback from communities and health extension workers",
  );

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);
  const [category, setCategory] = useState<string>("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [priority, setPriority] = useState<PriorityFilter>("all");
  const [dateRange, setDateRange] = useState<DateRange>(() => buildPresetRange("month"));
  const [page, setPage] = useState(1);

  const resetPage = () => setPage(1);

  const params: ListFeedbackParams = {
    page,
    limit: LIMIT,
    ...(debouncedSearch && { q: debouncedSearch }),
    ...(category !== "all" && { category }),
    ...(status !== "all" && { status }),
    ...(priority !== "all" && { priority }),
    ...(dateRange.start && { start_date: dateRange.start }),
    ...(dateRange.end && { end_date: dateRange.end }),
  };
  const statsParams = {
    ...(dateRange.start && { start_date: dateRange.start }),
    ...(dateRange.end && { end_date: dateRange.end }),
  };

  const { data, isLoading, isFetching } = useFeedbackList(params);
  const { data: stats, isLoading: statsLoading } = useFeedbackStats(statsParams);
  const remove = useDeleteFeedback();

  const items = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / LIMIT));
  const rangeStart = total === 0 ? 0 : (page - 1) * LIMIT + 1;
  const rangeEnd = Math.min(page * LIMIT, total);

  const hasActiveFilters =
    !!debouncedSearch || category !== "all" || status !== "all" || priority !== "all";

  const clearFilters = () => {
    setSearch("");
    setCategory("all");
    setStatus("all");
    setPriority("all");
    resetPage();
  };

  const handleDelete = (f: FeedbackListItem) =>
    remove.mutate(f.id, {
      onSuccess: () => toast.success("Feedback deleted"),
      onError: (e) => toast.error(getErrorMessage(e)),
    });

  const handleExport = () => {
    if (items.length === 0) {
      toast.info("Nothing to export");
      return;
    }
    const header = ["Subject", "Category", "Submitted By", "Status", "Priority", "Date"];
    const rows = items.map((f) => [
      f.subject,
      f.category,
      f.submitter?.full_name ?? "Unknown",
      STATUS_META[f.status].label,
      PRIORITY_META[f.priority].label,
      formatFeedbackDate(f.created_at).date,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "feedback-export.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported current page");
  };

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
        <Button variant="outline" size="lg" onClick={handleExport}>
          <Download className="size-4" />
          Export Report
        </Button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Feedback"
          value={stats?.total ?? 0}
          icon={MessageSquare}
          tone="primary"
          trend={stats?.trends?.total}
          loading={statsLoading}
        />
        <StatCard
          label="Resolved"
          value={stats?.resolved ?? 0}
          icon={CheckCircle2}
          tone="success"
          trend={stats?.trends?.resolved}
          loading={statsLoading}
        />
        <StatCard
          label="Pending"
          value={stats?.pending ?? 0}
          icon={Clock}
          tone="warning"
          trend={stats?.trends?.pending}
          loading={statsLoading}
        />
        <StatCard
          label="High Priority"
          value={stats?.high_priority ?? 0}
          icon={Flag}
          tone="destructive"
          trend={stats?.trends?.high_priority}
          loading={statsLoading}
        />
      </div>

      {/* Filter bar */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                resetPage();
              }}
              placeholder="Search feedback by subject or keyword..."
              className="pl-9"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:flex">
            <Select
              value={category}
              onValueChange={(v) => {
                setCategory(v);
                resetPage();
              }}
            >
              <SelectTrigger className="lg:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {FEEDBACK_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={status}
              onValueChange={(v) => {
                setStatus(v as StatusFilter);
                resetPage();
              }}
            >
              <SelectTrigger className="lg:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="new">New</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={priority}
              onValueChange={(v) => {
                setPriority(v as PriorityFilter);
                resetPage();
              }}
            >
              <SelectTrigger className="lg:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priorities</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="ghost"
              onClick={clearFilters}
              disabled={!hasActiveFilters}
              className="text-muted-foreground"
            >
              <RotateCcw className="size-4" />
              Reset Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-foreground">Feedback List</h2>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
              {total.toLocaleString()} items
            </span>
          </div>

          {isLoading ? (
            <TableSkeleton />
          ) : items.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs font-medium text-muted-foreground">
                    <th className="px-3 py-2.5 font-medium">Subject</th>
                    <th className="px-3 py-2.5 font-medium">Category</th>
                    <th className="px-3 py-2.5 font-medium">Submitted By</th>
                    <th className="px-3 py-2.5 font-medium">Date</th>
                    <th className="px-3 py-2.5 font-medium">Status</th>
                    <th className="px-3 py-2.5 font-medium">Priority</th>
                    <th className="px-3 py-2.5 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((f) => {
                    const { date, time } = formatFeedbackDate(f.created_at);
                    return (
                      <tr
                        key={f.id}
                        className="border-b border-border/60 transition-colors hover:bg-muted/40"
                      >
                        <td className="px-3 py-3">
                          <Link
                            href={`/feedback/${f.id}`}
                            className="block max-w-xs"
                          >
                            <p className="font-medium text-foreground hover:text-primary">
                              {f.subject}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {f.message}
                            </p>
                          </Link>
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={cn(
                              "inline-flex rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
                              categoryBadgeClass(f.category),
                            )}
                          >
                            {f.category}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2.5">
                            <Avatar className="size-9 shrink-0">
                              {f.submitter?.avatar_url ? (
                                <AvatarImage
                                  src={f.submitter.avatar_url}
                                  alt={f.submitter.full_name}
                                />
                              ) : null}
                              <AvatarFallback className="bg-primary/10 text-xs text-primary">
                                {initials(f.submitter?.full_name)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0 space-y-0.5">
                              <p className="truncate text-sm font-medium text-foreground">
                                {f.submitter?.full_name ?? "Unknown"}
                              </p>
                              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                {f.submitter?.role ? (
                                  <span className="rounded bg-muted px-1 py-0.5 text-[10px] font-medium uppercase tracking-wide shrink-0">
                                    {f.submitter.role}
                                  </span>
                                ) : null}
                                {f.submitter?.email ? (
                                  <span className="truncate">{f.submitter.email}</span>
                                ) : null}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <p className="text-foreground">{date}</p>
                          <p className="text-xs text-muted-foreground">{time}</p>
                        </td>
                        <td className="px-3 py-3">
                          <StatusBadge status={f.status} />
                        </td>
                        <td className="px-3 py-3">
                          <PriorityBadge priority={f.priority} />
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              asChild
                              variant="ghost"
                              size="icon-sm"
                              aria-label="View feedback"
                            >
                              <Link href={`/feedback/${f.id}`}>
                                <Eye className="size-4" />
                              </Link>
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label="More actions"
                                >
                                  <MoreVertical className="size-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-44">
                                <DropdownMenuItem asChild>
                                  <Link href={`/feedback/${f.id}`}>
                                    <Eye className="size-4" />
                                    View details
                                  </Link>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  variant="destructive"
                                  onSelect={() => handleDelete(f)}
                                >
                                  <Trash2 className="size-4" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {total > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <p className="text-sm text-muted-foreground">
                Showing {rangeStart} to {rangeEnd} of {total.toLocaleString()} items
                {isFetching ? " · updating…" : ""}
              </p>
              <div className="flex items-center gap-1">
                <PagerButton disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                  ‹
                </PagerButton>
                {buildPageList(page, totalPages).map((p, i) =>
                  p === "…" ? (
                    <span key={`gap-${i}`} className="px-1 text-sm text-muted-foreground">
                      …
                    </span>
                  ) : (
                    <PagerButton key={p} active={p === page} onClick={() => setPage(p)}>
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
  );
}

function TableSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 py-3">
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-2/3" />
          </div>
          <Skeleton className="size-8 rounded-full" />
          <Skeleton className="h-5 w-20 rounded-full" />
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
        <MessageSquare className="size-6" />
      </span>
      <div>
        <p className="font-medium text-foreground">No feedback found</p>
        <p className="text-sm text-muted-foreground">
          Try adjusting your search or filters.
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
