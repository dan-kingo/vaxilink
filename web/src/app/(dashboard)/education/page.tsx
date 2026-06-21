"use client";

import { useState } from "react";
import Link from "next/link";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import {
  Download,
  Eye,
  FileEdit,
  FileText,
  Files,
  MoreVertical,
  Pencil,
  Plus,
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
  CONTENT_CATEGORIES,
  CONTENT_LANGUAGES,
  categoryBadgeClass,
  categoryColor,
  formatContentDate,
  formatViews,
} from "@/components/education/content-meta";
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
import {
  useContentList,
  useContentStats,
  useDeleteContent,
  usePublishContent,
} from "@/hooks/use-educational-content";
import { usePageHeader } from "@/hooks/use-page-header";
import { useConfirm } from "@/providers/confirm-provider";
import { getErrorMessage } from "@/lib/axios";
import { cn } from "@/lib/utils";
import type { EducationalContent, ListContentParams } from "@/types/models";

const LIMIT = 10;

type StatusFilter = "all" | "published" | "draft";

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
  icon: typeof Files;
  tone: "primary" | "success" | "warning" | "accent";
  trend: number | null | undefined;
  loading: boolean;
}) {
  const toneClass = {
    primary: "bg-primary/10 text-primary",
    success: "bg-success/10 text-success",
    warning: "bg-warning/10 text-warning",
    accent: "bg-[var(--chart-5)]/10 text-[var(--chart-5)]",
  }[tone];
  const valueClass = {
    primary: "text-primary",
    success: "text-success",
    warning: "text-warning",
    accent: "text-[var(--chart-5)]",
  }[tone];

  const up = typeof trend === "number" && trend >= 0;
  const TrendIcon = up ? TrendingUp : TrendingDown;

  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-3 p-5">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          {loading ? (
            <Skeleton className="my-1 h-8 w-20" />
          ) : (
            <p className={cn("text-3xl font-bold", valueClass)}>{value.toLocaleString()}</p>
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
        <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl", toneClass)}>
          <Icon className="size-5" />
        </span>
      </CardContent>
    </Card>
  );
}

function StatusBadge({ published }: { published: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        published ? "bg-success/10 text-success" : "bg-warning/10 text-warning",
      )}
    >
      <span className={cn("size-1.5 rounded-full", published ? "bg-success" : "bg-warning")} />
      {published ? "Published" : "Draft"}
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

export default function EducationContentPage() {
  usePageHeader(
    "Health Education Content",
    "Create, manage and publish health education materials for communities and HEWs",
  );

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [language, setLanguage] = useState("all");
  const [dateRange, setDateRange] = useState<DateRange>(() => buildPresetRange("month"));
  const [page, setPage] = useState(1);

  const resetPage = () => setPage(1);

  const params: ListContentParams = {
    page,
    limit: LIMIT,
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(category !== "all" && { category }),
    ...(status !== "all" && { is_published: status === "published" }),
    ...(language !== "all" && { language }),
    ...(dateRange.start && { start_date: dateRange.start }),
    ...(dateRange.end && { end_date: dateRange.end }),
  };
  const statsParams = {
    ...(dateRange.start && { start_date: dateRange.start }),
    ...(dateRange.end && { end_date: dateRange.end }),
  };

  const { data, isLoading, isFetching } = useContentList(params);
  const { data: stats, isLoading: statsLoading } = useContentStats(statsParams);
  const remove = useDeleteContent();
  const publish = usePublishContent();
  const confirm = useConfirm();

  const items = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / LIMIT));
  const rangeStart = total === 0 ? 0 : (page - 1) * LIMIT + 1;
  const rangeEnd = Math.min(page * LIMIT, total);

  const hasActiveFilters =
    !!debouncedSearch || category !== "all" || status !== "all" || language !== "all";

  const clearFilters = () => {
    setSearch("");
    setCategory("all");
    setStatus("all");
    setLanguage("all");
    resetPage();
  };

  const handleDelete = async (c: EducationalContent) => {
    const ok = await confirm({
      title: "Delete content",
      description: `"${c.title}" will be permanently deleted.`,
      confirmText: "Delete",
      variant: "destructive",
    });
    if (!ok) return;
    remove.mutate(c.id, {
      onSuccess: () => toast.success("Content deleted"),
      onError: (e) => toast.error(getErrorMessage(e)),
    });
  };

  const handlePublishToggle = (c: EducationalContent) =>
    publish.mutate(
      { id: c.id, publish: !c.is_published },
      {
        onSuccess: () => toast.success(c.is_published ? "Unpublished" : "Published"),
        onError: (e) => toast.error(getErrorMessage(e)),
      },
    );

  const handleExport = () => {
    if (items.length === 0) {
      toast.info("Nothing to export");
      return;
    }
    const header = ["Title", "Category", "Language", "Status", "Publish Date", "Views", "Engagement"];
    const rows = items.map((c) => [
      c.title,
      c.category ?? "",
      c.language,
      c.is_published ? "Published" : "Draft",
      formatContentDate(c.published_at),
      String(c.views),
      `${c.engagement_rate}%`,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "education-content.csv";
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
        <Button asChild size="lg">
          <Link href="/education/new">
            <Plus className="size-4" />
            Create New Content
          </Link>
        </Button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Articles"
          value={stats?.total ?? 0}
          icon={Files}
          tone="primary"
          trend={stats?.trends?.total}
          loading={statsLoading}
        />
        <StatCard
          label="Published"
          value={stats?.published ?? 0}
          icon={FileText}
          tone="success"
          trend={stats?.trends?.published}
          loading={statsLoading}
        />
        <StatCard
          label="Drafts"
          value={stats?.drafts ?? 0}
          icon={FileEdit}
          tone="warning"
          trend={stats?.trends?.drafts}
          loading={statsLoading}
        />
        <StatCard
          label="Total Views"
          value={stats?.total_views ?? 0}
          icon={Eye}
          tone="accent"
          trend={stats?.trends?.total_views}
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
              placeholder="Search content by title or keyword..."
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
                {CONTENT_CATEGORIES.map((c) => (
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
              <SelectTrigger className="lg:w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="published">Published</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={language}
              onValueChange={(v) => {
                setLanguage(v);
                resetPage();
              }}
            >
              <SelectTrigger className="lg:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Languages</SelectItem>
                {CONTENT_LANGUAGES.map((l) => (
                  <SelectItem key={l} value={l}>
                    {l}
                  </SelectItem>
                ))}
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

      {/* Main grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Content library */}
        <Card className="xl:col-span-2">
          <CardContent className="space-y-4 p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-foreground">Content Library</h2>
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
                <table className="w-full min-w-[820px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs font-medium text-muted-foreground">
                      <th className="px-3 py-2.5 font-medium">Title</th>
                      <th className="px-3 py-2.5 font-medium">Category</th>
                      <th className="px-3 py-2.5 font-medium">Language</th>
                      <th className="px-3 py-2.5 font-medium">Status</th>
                      <th className="px-3 py-2.5 font-medium">Publish Date</th>
                      <th className="px-3 py-2.5 font-medium">Views</th>
                      <th className="px-3 py-2.5 font-medium">Engagement</th>
                      <th className="px-3 py-2.5 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((c) => (
                      <tr
                        key={c.id}
                        className="border-b border-border/60 transition-colors hover:bg-muted/40"
                      >
                        <td className="px-3 py-3">
                          <Link href={`/education/${c.id}`} className="flex items-center gap-3">
                            <span className="size-11 shrink-0 overflow-hidden rounded-lg bg-muted">
                              {c.thumbnail_url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={c.thumbnail_url}
                                  alt={c.title}
                                  className="size-full object-cover"
                                />
                              ) : (
                                <span className="flex size-full items-center justify-center text-muted-foreground">
                                  <FileText className="size-4" />
                                </span>
                              )}
                            </span>
                            <span className="min-w-0 max-w-xs">
                              <span className="block truncate font-medium text-foreground hover:text-primary">
                                {c.title}
                              </span>
                              <span className="block truncate text-xs text-muted-foreground">
                                {c.short_description ?? "—"}
                              </span>
                            </span>
                          </Link>
                        </td>
                        <td className="px-3 py-3">
                          {c.category ? (
                            <span
                              className={cn(
                                "inline-flex rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
                                categoryBadgeClass(c.category),
                              )}
                            >
                              {c.category}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-muted-foreground">{c.language}</td>
                        <td className="px-3 py-3">
                          <StatusBadge published={c.is_published} />
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">
                          {formatContentDate(c.published_at)}
                        </td>
                        <td className="px-3 py-3 text-muted-foreground">
                          {c.is_published ? formatViews(c.views) : "—"}
                        </td>
                        <td className="px-3 py-3 text-muted-foreground">
                          {c.is_published ? `${c.engagement_rate}%` : "—"}
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <Button asChild variant="ghost" size="icon-sm" aria-label="Edit content">
                              <Link href={`/education/${c.id}`}>
                                <Pencil className="size-4" />
                              </Link>
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon-sm" aria-label="More actions">
                                  <MoreVertical className="size-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-44">
                                <DropdownMenuItem asChild>
                                  <Link href={`/education/${c.id}`}>
                                    <Pencil className="size-4" />
                                    Edit
                                  </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => handlePublishToggle(c)}>
                                  <Eye className="size-4" />
                                  {c.is_published ? "Unpublish" : "Publish"}
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  variant="destructive"
                                  onSelect={() => handleDelete(c)}
                                >
                                  <Trash2 className="size-4" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </td>
                      </tr>
                    ))}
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

        {/* Side panels */}
        <div className="space-y-6">
          <TopPerforming stats={stats} loading={statsLoading} />
          <CategoryDonut stats={stats} loading={statsLoading} />
        </div>
      </div>
    </div>
  );
}

function TopPerforming({
  stats,
  loading,
}: {
  stats: ReturnType<typeof useContentStats>["data"];
  loading: boolean;
}) {
  const items = stats?.top_performing ?? [];
  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <h2 className="text-base font-semibold text-foreground">Top Performing Content</h2>
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="size-10 rounded-lg" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-2/3" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground">No published content yet.</p>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={item.id}>
                <Link href={`/education/${item.id}`} className="flex items-center gap-3">
                  <span className="size-10 shrink-0 overflow-hidden rounded-lg bg-muted">
                    {item.thumbnail_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.thumbnail_url} alt={item.title} className="size-full object-cover" />
                    ) : (
                      <span className="flex size-full items-center justify-center text-muted-foreground">
                        <FileText className="size-4" />
                      </span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-foreground hover:text-primary">
                      {item.title}
                    </span>
                    <span className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Eye className="size-3" />
                        {formatViews(item.views)}
                      </span>
                      <span className="text-success">↑ {item.engagement_rate}%</span>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function CategoryDonut({
  stats,
  loading,
}: {
  stats: ReturnType<typeof useContentStats>["data"];
  loading: boolean;
}) {
  const data = stats?.by_category ?? [];
  const total = data.reduce((sum, d) => sum + d.count, 0);

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <h2 className="text-base font-semibold text-foreground">Content by Category</h2>
        {loading ? (
          <Skeleton className="mx-auto h-44 w-44 rounded-full" />
        ) : total === 0 ? (
          <p className="text-sm text-muted-foreground">No content yet.</p>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <div className="relative h-44 w-44">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="count"
                    nameKey="category"
                    innerRadius={58}
                    outerRadius={84}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {data.map((d) => (
                      <Cell key={d.category} fill={categoryColor(d.category)} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-foreground">{total}</span>
                <span className="text-xs text-muted-foreground">Total</span>
              </div>
            </div>
            <ul className="w-full space-y-1.5">
              {data.map((d) => {
                const pct = total > 0 ? Math.round((d.count / total) * 100) : 0;
                return (
                  <li key={d.category} className="flex items-center justify-between gap-2 text-sm">
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: categoryColor(d.category) }}
                      />
                      <span className="truncate text-foreground">{d.category}</span>
                    </span>
                    <span className="shrink-0 text-muted-foreground">
                      {pct}% ({d.count})
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function TableSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 py-3">
          <Skeleton className="size-11 rounded-lg" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-2/3" />
          </div>
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <FileText className="size-6" />
      </span>
      <div>
        <p className="font-medium text-foreground">No content found</p>
        <p className="text-sm text-muted-foreground">Try adjusting your search or filters.</p>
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
