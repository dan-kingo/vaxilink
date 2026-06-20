"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  Baby,
  ChevronLeft,
  ChevronRight,
  Download,
  Info,
  MapPin,
  Megaphone,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";

import { CoverageTrendChart } from "@/components/dashboard/coverage-trend-chart";
import { TONE_COLOR } from "@/components/dashboard/dashboard-data";
import { StatCard } from "@/components/dashboard/stat-card";
import {
  DateRangeFilter,
  buildPresetRange,
  type DateRange,
} from "@/components/notifications/date-range-filter";
import {
  RISK_TONE,
  useZeroDoseData,
  type RiskLevel,
  type TrendPeriod,
} from "@/components/zero-dose/use-zero-dose-data";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useRegions } from "@/hooks/use-locations";
import { usePageHeader } from "@/hooks/use-page-header";
import { cn } from "@/lib/utils";

const ALL = "all";
const PAGE_SIZE = 10;
const RISK_LEVELS: RiskLevel[] = ["High", "Medium", "Low"];

function PanelTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="flex items-center gap-1.5 text-base font-semibold text-foreground">
      {children}
      <Info className="size-3.5 text-muted-foreground/60" />
    </h2>
  );
}

export default function ZeroDosePage() {
  usePageHeader(
    "Zero-Dose Management",
    "Monitor and manage zero-dose children across all regions",
  );

  const [regionId, setRegionId] = useState(ALL);
  const [risk, setRisk] = useState<RiskLevel | typeof ALL>(ALL);
  const [dateRange, setDateRange] = useState<DateRange>(() => buildPresetRange("all"));
  const [trendPeriod, setTrendPeriod] = useState<TrendPeriod>("monthly");
  const [page, setPage] = useState(1);

  const regionsQuery = useRegions();
  const regions = regionsQuery.data ?? [];

  const filters = {
    ...(regionId !== ALL ? { regionId } : {}),
    ...(risk !== ALL ? { riskLevel: risk } : {}),
    startDate: dateRange.start,
    endDate: dateRange.end,
    trendPeriod,
  };

  const {
    stats,
    locations,
    highRiskCount,
    regionalComparison,
    trend,
    isStatsLoading,
    isLocationsLoading,
    isComparisonLoading,
    isTrendLoading,
  } = useZeroDoseData(filters);

  // Reset to the first page whenever the active filters change. Adjusting state
  // during render (rather than in an effect) avoids a cascading re-render.
  const filterKey = `${regionId}|${risk}|${dateRange.start ?? ""}|${dateRange.end ?? ""}`;
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (filterKey !== prevFilterKey) {
    setPrevFilterKey(filterKey);
    setPage(1);
  }

  const totalPages = Math.max(1, Math.ceil(locations.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = useMemo(
    () => locations.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [locations, currentPage],
  );

  const isFiltered = regionId !== ALL || risk !== ALL || dateRange.preset !== "all";

  const clearFilters = () => {
    setRegionId(ALL);
    setRisk(ALL);
    setDateRange(buildPresetRange("all"));
  };

  const handleExport = () => {
    if (locations.length === 0) {
      toast.info("Nothing to export");
      return;
    }
    const header = ["Region", "Woreda", "Kebele", "Zero-Dose Children", "Risk Level"];
    const rows = locations.map((l) => [l.region, l.woreda, l.kebele, String(l.count), l.risk]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "zero-dose-by-location.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Zero-dose report exported");
  };

  return (
    <div className="space-y-6">
      {/* Filter bar */}
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Select value={regionId} onValueChange={setRegionId}>
          <SelectTrigger className="w-full bg-card sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All Regions</SelectItem>
            {regions.map((r) => (
              <SelectItem key={r.id} value={r.id}>
                {r.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={risk} onValueChange={(v) => setRisk(v as RiskLevel | typeof ALL)}>
          <SelectTrigger className="w-full bg-card sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All Risk Levels</SelectItem>
            {RISK_LEVELS.map((level) => (
              <SelectItem key={level} value={level}>
                {level} Risk
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <DateRangeFilter value={dateRange} onChange={setDateRange} />

        {isFiltered ? (
          <Button variant="ghost" size="lg" onClick={clearFilters}>
            Clear Filters
          </Button>
        ) : null}

        <Button variant="outline" size="lg" onClick={handleExport}>
          <Download className="size-4" />
          Export Report
        </Button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {isStatsLoading ? (
          Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
        ) : (
          <>
            <StatCard
              label="Total Zero-Dose"
              value={stats.totalZeroDose.toLocaleString("en-US")}
              icon={Baby}
              tone="destructive"
            />
            <StatCard
              label="Affected Locations"
              value={stats.affectedLocations.toLocaleString("en-US")}
              icon={MapPin}
              tone="warning"
            />
            <StatCard
              label="National Coverage"
              value={`${stats.nationalCoverage}%`}
              icon={ShieldCheck}
              tone="success"
            />
            <StatCard
              label="Critical Areas"
              value={stats.criticalAreas.toLocaleString("en-US")}
              icon={AlertTriangle}
              tone="destructive"
            />
          </>
        )}
      </div>

      {/* Location table (left) + trend & comparison (right) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        {/* Zero-dose children by location */}
        <Card className="lg:col-span-3">
          <CardContent className="space-y-4 p-5">
            <PanelTitle>Zero-Dose Children by Location</PanelTitle>
            <LocationTable rows={pageRows} loading={isLocationsLoading} />
            {locations.length > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-xs text-muted-foreground">
                  Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                  {Math.min(currentPage * PAGE_SIZE, locations.length)} of {locations.length}{" "}
                  locations
                </p>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-8"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="size-4" />
                  </Button>
                  <span className="px-1 text-sm text-muted-foreground">
                    {currentPage} / {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-8"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    <ChevronRight className="size-4" />
                  </Button>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* Right column: trend + regional comparison */}
        <div className="flex flex-col gap-4 lg:col-span-2">
          <Card>
            <CardContent className="space-y-4 p-5">
              <div className="flex items-center justify-between gap-3">
                <PanelTitle>Coverage Trend</PanelTitle>
                <Select value={trendPeriod} onValueChange={(v) => setTrendPeriod(v as TrendPeriod)}>
                  <SelectTrigger className="w-28" size="sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="quarterly">Quarterly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {isTrendLoading ? (
                <Skeleton className="h-64 w-full" />
              ) : trend.length === 0 ? (
                <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
                  No trend data for this selection.
                </div>
              ) : (
                <CoverageTrendChart data={trend} />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-4 p-5">
              <PanelTitle>Regional Zero-Dose Comparison</PanelTitle>
              <RegionalComparisonChart
                data={regionalComparison}
                loading={isComparisonLoading}
              />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* System status + recommended actions */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-1">
          <CardContent className="space-y-3 p-5">
            <PanelTitle>System Status</PanelTitle>
            <div className="flex items-center gap-2">
              <span className="flex size-2.5 items-center justify-center">
                <span className="size-2.5 animate-pulse rounded-full bg-success" />
              </span>
              <span className="text-sm font-medium text-foreground">All Systems Operational</span>
            </div>
            <p className="text-xs text-muted-foreground">Data refreshes on each page load.</p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardContent className="space-y-4 p-5">
            <PanelTitle>Recommended Actions</PanelTitle>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <ActionItem
                icon={AlertTriangle}
                tone="destructive"
                title={
                  highRiskCount > 0
                    ? `Focus on ${highRiskCount} high-risk ${highRiskCount === 1 ? "kebele" : "kebeles"}`
                    : "No high-risk kebeles detected"
                }
                detail="Prioritise outreach where zero-dose counts are highest"
              />
              <ActionItem
                icon={UserPlus}
                tone="primary"
                title="Assign additional HEWs"
                detail="Direct health workers to high-workload areas"
              />
              <ActionItem
                icon={Megaphone}
                tone="warning"
                title="Community awareness campaigns"
                detail="Increase vaccination awareness in affected woredas"
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCardSkeleton() {
  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-7 w-20" />
        </div>
        <Skeleton className="size-11 rounded-xl" />
      </CardContent>
    </Card>
  );
}

function LocationTable({
  rows,
  loading,
}: {
  rows: { id: string; region: string; woreda: string; kebele: string; count: number; risk: RiskLevel }[];
  loading: boolean;
}) {
  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-9 w-full" />
        ))}
      </div>
    );
  }
  if (rows.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        No zero-dose children found for this selection.
      </p>
    );
  }
  return (
    <div className="-mx-2 overflow-x-auto">
      <table className="w-full min-w-[480px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs font-medium text-muted-foreground">
            <th className="px-3 py-2.5 font-medium">Region</th>
            <th className="px-3 py-2.5 font-medium">Woreda</th>
            <th className="px-3 py-2.5 font-medium">Kebele</th>
            <th className="px-3 py-2.5 text-right font-medium">Zero-Dose</th>
            <th className="px-3 py-2.5 font-medium">Risk Level</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b border-border/60 transition-colors hover:bg-muted/40">
              <td className="px-3 py-3 font-medium text-foreground">{r.region}</td>
              <td className="px-3 py-3 text-muted-foreground">{r.woreda}</td>
              <td className="px-3 py-3 text-muted-foreground">{r.kebele}</td>
              <td className="px-3 py-3 text-right font-medium text-foreground">
                {r.count.toLocaleString("en-US")}
              </td>
              <td className="px-3 py-3">
                <span
                  className={cn(
                    "inline-flex rounded-full px-2 py-0.5 text-xs font-medium",
                    RISK_TONE[r.risk].bg,
                    RISK_TONE[r.risk].text,
                  )}
                >
                  {r.risk}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RegionalComparisonChart({
  data,
  loading,
}: {
  data: { name: string; percentage: number; count: number }[];
  loading: boolean;
}) {
  const zeroDoseColor = (pct: number) =>
    pct >= 10 ? TONE_COLOR.destructive : pct >= 5 ? TONE_COLOR.warning : TONE_COLOR.success;

  if (loading) {
    return <Skeleton className="h-56 w-full" />;
  }
  if (data.length === 0 || data.every((d) => d.percentage === 0)) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-muted-foreground">
        No zero-dose data for this selection.
      </div>
    );
  }
  return (
    <div className="h-56 w-full">
      <p className="mb-1 text-xs text-muted-foreground">Zero-Dose %</p>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 18, right: 8, left: -12, bottom: 0 }}>
          <XAxis
            dataKey="name"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }}
            interval={0}
            angle={-25}
            textAnchor="end"
            height={48}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
            width={40}
            tickFormatter={(v) => `${v}%`}
          />
          <Bar dataKey="percentage" radius={[6, 6, 0, 0]} maxBarSize={48}>
            <LabelList
              dataKey="percentage"
              position="top"
              formatter={(v) => (v == null ? "" : `${v}%`)}
              style={{ fontSize: 10, fontWeight: 600, fill: "var(--color-foreground)" }}
            />
            {data.map((d) => (
              // A higher zero-dose share is worse: red ≥10%, amber ≥5%, else green.
              <Cell key={d.name} fill={zeroDoseColor(d.percentage)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function ActionItem({
  icon: Icon,
  tone,
  title,
  detail,
}: {
  icon: typeof AlertTriangle;
  tone: "primary" | "success" | "warning" | "destructive";
  title: string;
  detail: string;
}) {
  const toneBg: Record<string, string> = {
    primary: "bg-primary/10 text-primary",
    success: "bg-success/10 text-success",
    warning: "bg-warning/10 text-warning",
    destructive: "bg-destructive/10 text-destructive",
  };
  return (
    <div className="flex items-start gap-3 rounded-lg border border-border/60 p-3">
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-full",
          toneBg[tone],
        )}
      >
        <Icon className="size-4" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground">{detail}</p>
      </div>
    </div>
  );
}
