"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  Baby,
  Download,
  Info,
  MapPin,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";

import { CoverageTrendChart } from "@/components/dashboard/coverage-trend-chart";
import {
  COVERAGE_LEGEND,
  TONE_COLOR,
  coverageColor,
  coverageTone,
} from "@/components/dashboard/dashboard-data";
import { EthiopiaMap } from "@/components/dashboard/ethiopia-map";
import { StatCard } from "@/components/dashboard/stat-card";
import {
  LEVEL_LABEL,
  useCoverageAnalytics,
  type CoverageRow,
  type TrendPeriod,
} from "@/components/coverage-analytics/use-coverage-analytics";
import {
  DateRangeFilter,
  buildPresetRange,
  type DateRange,
} from "@/components/notifications/date-range-filter";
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
import { useRegions, useWoredas, useZones } from "@/hooks/use-locations";
import { usePageHeader } from "@/hooks/use-page-header";
import { cn } from "@/lib/utils";

const ALL = "all";

function PanelTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="flex items-center gap-1.5 text-base font-semibold text-foreground">
      {children}
      <Info className="size-3.5 text-muted-foreground/60" />
    </h2>
  );
}

export default function CoverageAnalyticsPage() {
  usePageHeader(
    "Regional Analytics",
    "Detailed vaccination coverage insights and regional performance analytics",
  );

  const [regionId, setRegionId] = useState(ALL);
  const [zoneId, setZoneId] = useState(ALL);
  const [woredaId, setWoredaId] = useState(ALL);
  const [dateRange, setDateRange] = useState<DateRange>(() => buildPresetRange("all"));
  const [trendPeriod, setTrendPeriod] = useState<TrendPeriod>("monthly");

  const regionsQuery = useRegions();
  const zonesQuery = useZones(regionId !== ALL ? { regionId } : {});
  const woredasQuery = useWoredas(zoneId !== ALL ? { zoneId } : {});

  const regions = regionsQuery.data ?? [];
  const zones = zonesQuery.data ?? [];
  const woredas = woredasQuery.data?.data ?? [];

  const filters = {
    ...(regionId !== ALL ? { regionId } : {}),
    ...(zoneId !== ALL ? { zoneId } : {}),
    ...(woredaId !== ALL ? { woredaId } : {}),
    startDate: dateRange.start,
    endDate: dateRange.end,
    trendPeriod,
  };

  const {
    childLevel,
    stats,
    breakdown,
    regionCoverageMap,
    nationalAverage,
    topRegions,
    lowestRegions,
    trend,
    breakdownLoading,
    isStatsLoading,
    isTrendLoading,
  } = useCoverageAnalytics(filters);

  // Scope label for the breakdown panel title, e.g. "Coverage by Zone (Tigray)".
  const scopeName =
    woredaId !== ALL
      ? (woredas.find((w) => w.id === woredaId)?.name ?? "")
      : zoneId !== ALL
        ? (zones.find((z) => z.id === zoneId)?.name ?? "")
        : regionId !== ALL
          ? (regions.find((r) => r.id === regionId)?.name ?? "")
          : "All Regions";

  const comparisonTitle =
    childLevel === "region" ? "Regional Comparison" : `${LEVEL_LABEL[childLevel]} Comparison`;

  const onRegionChange = (v: string) => {
    setRegionId(v);
    setZoneId(ALL);
    setWoredaId(ALL);
  };
  const onZoneChange = (v: string) => {
    setZoneId(v);
    setWoredaId(ALL);
  };

  const handleExport = () => {
    if (breakdown.length === 0) {
      toast.info("Nothing to export");
      return;
    }
    const header = [LEVEL_LABEL[childLevel], "Total Children", "Vaccinated", "Coverage %", "Zero-Dose"];
    const rows = breakdown.map((r) => [
      r.name,
      String(r.totalChildren),
      String(r.vaccinated),
      `${r.coverage}%`,
      String(r.zeroDose),
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "coverage-analytics.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Coverage report exported");
  };

  return (
    <div className="space-y-6">
      {/* Filter bar */}
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Select value={regionId} onValueChange={onRegionChange}>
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

        <Select value={zoneId} onValueChange={onZoneChange} disabled={regionId === ALL}>
          <SelectTrigger className="w-full bg-card sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All Zones</SelectItem>
            {zones.map((z) => (
              <SelectItem key={z.id} value={z.id}>
                {z.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={woredaId} onValueChange={setWoredaId} disabled={zoneId === ALL}>
          <SelectTrigger className="w-full bg-card sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All Woredas</SelectItem>
            {woredas.map((w) => (
              <SelectItem key={w.id} value={w.id}>
                {w.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <DateRangeFilter value={dateRange} onChange={setDateRange} />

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
              label="Vaccination Coverage"
              value={`${stats.coverage}%`}
              icon={ShieldCheck}
              tone="primary"
            />
            <StatCard
              label="Fully Vaccinated"
              value={stats.fullyVaccinated.toLocaleString("en-US")}
              icon={TrendingUp}
              tone="success"
            />
            <StatCard
              label="Zero-Dose Children"
              value={stats.zeroDose.toLocaleString("en-US")}
              icon={Baby}
              tone="warning"
            />
            <StatCard
              label="Defaulters"
              value={stats.defaulters.toLocaleString("en-US")}
              icon={AlertTriangle}
              tone="destructive"
            />
          </>
        )}
      </div>

      {/* Coverage Trends — full width */}
      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <PanelTitle>Coverage Trends</PanelTitle>
            <Select value={trendPeriod} onValueChange={(v) => setTrendPeriod(v as TrendPeriod)}>
              <SelectTrigger className="w-32" size="sm">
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
            <Skeleton className="h-64 w-full sm:h-72" />
          ) : trend.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-muted-foreground sm:h-72">
              No coverage trend data for this selection.
            </div>
          ) : (
            <CoverageTrendChart data={trend} />
          )}
        </CardContent>
      </Card>

      {/* Vaccination Status (70%) + Regional Comparison (30%) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[7fr_3fr]">
        <Card>
          <CardContent className="space-y-4 p-5">
            <PanelTitle>Vaccination Status</PanelTitle>
            <VaccinationStatusChart stats={stats} />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4 p-5">
            <PanelTitle>{comparisonTitle}</PanelTitle>
            <ComparisonBars rows={breakdown} loading={breakdownLoading} />
          </CardContent>
        </Card>
      </div>

      {/* Regional Coverage Map — full width */}
      <Card>
        <CardContent className="space-y-4 p-5">
          <PanelTitle>Regional Coverage Map</PanelTitle>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <EthiopiaMap coverage={regionCoverageMap} />
            </div>
            <div className="shrink-0 space-y-2.5">
              {COVERAGE_LEGEND.map((bucket) => (
                <div key={bucket.label} className="flex items-center gap-2">
                  <span
                    className="size-3 rounded-full"
                    style={{ backgroundColor: bucket.color }}
                  />
                  <span className="text-xs text-muted-foreground">{bucket.label}</span>
                </div>
              ))}
              <div className="pt-2">
                <p className="text-xs text-muted-foreground">National Average</p>
                <p className="text-2xl font-bold text-primary">{nationalAverage}%</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Coverage by Region — full width */}
      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <PanelTitle>Coverage by {LEVEL_LABEL[childLevel]}</PanelTitle>
            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
              <MapPin className="size-3" />
              {scopeName}
            </span>
          </div>
          <BreakdownTable rows={breakdown} level={LEVEL_LABEL[childLevel]} loading={breakdownLoading} />
        </CardContent>
      </Card>

      {/* Top + lowest performing regions */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-4 p-5">
            <PanelTitle>Top Performing Regions</PanelTitle>
            <RankingTable rows={topRegions} loading={breakdownLoading} />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-4 p-5">
            <PanelTitle>Lowest Performing Regions</PanelTitle>
            <RankingTable rows={lowestRegions} loading={breakdownLoading} />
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

function VaccinationStatusChart({
  stats,
}: {
  stats: { fullyVaccinated: number; zeroDose: number; defaulters: number };
}) {
  const data = [
    { name: "Fully Vaccinated", value: stats.fullyVaccinated, color: TONE_COLOR.success },
    { name: "Zero-Dose", value: stats.zeroDose, color: TONE_COLOR.warning },
    { name: "Defaulters", value: stats.defaulters, color: TONE_COLOR.destructive },
  ];

  const allZero = data.every((d) => d.value === 0);
  if (allZero) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-muted-foreground sm:h-72">
        No data for this selection.
      </div>
    );
  }

  return (
    <div className="h-64 w-full sm:h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 16, right: 8, left: -8, bottom: 0 }}>
          <XAxis
            dataKey="name"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
            interval={0}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
            width={44}
            tickFormatter={(v) => Intl.NumberFormat("en", { notation: "compact" }).format(v)}
          />
          <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={64}>
            {data.map((d) => (
              <Cell key={d.name} fill={d.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function ComparisonBars({ rows, loading }: { rows: CoverageRow[]; loading: boolean }) {
  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="space-y-1.5">
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-2.5 w-full rounded-full" />
          </div>
        ))}
      </div>
    );
  }
  if (rows.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No data for this selection.</p>;
  }
  return (
    <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
      {rows.map((r) => (
        <div key={r.id} className="space-y-1">
          <div className="flex items-center justify-between text-sm">
            <span className="truncate text-foreground">{r.name}</span>
            <span className="shrink-0 font-medium text-muted-foreground">{r.coverage}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full"
              style={{
                width: `${r.coverage}%`,
                backgroundColor: TONE_COLOR[coverageTone(r.coverage)],
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function BreakdownTable({
  rows,
  level,
  loading,
}: {
  rows: CoverageRow[];
  level: string;
  loading: boolean;
}) {
  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-9 w-full" />
        ))}
      </div>
    );
  }
  if (rows.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No coverage data available.</p>;
  }
  return (
    <div className="-mx-2 max-h-80 overflow-auto">
      <table className="w-full min-w-[420px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs font-medium text-muted-foreground">
            <th className="px-3 py-2.5 font-medium">{level}</th>
            <th className="px-3 py-2.5 text-right font-medium">Children</th>
            <th className="px-3 py-2.5 font-medium">Coverage</th>
            <th className="px-3 py-2.5 text-right font-medium">Zero-Dose</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b border-border/60 transition-colors hover:bg-muted/40">
              <td className="px-3 py-3 font-medium text-foreground">{r.name}</td>
              <td className="px-3 py-3 text-right text-muted-foreground">
                {r.totalChildren.toLocaleString("en-US")}
              </td>
              <td className="px-3 py-3">
                <div className="flex items-center gap-2">
                  <span className="w-9 shrink-0 text-sm font-medium text-foreground">{r.coverage}%</span>
                  <div className="h-2 w-full max-w-24 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${r.coverage}%`,
                        backgroundColor: coverageColor(r.coverage),
                      }}
                    />
                  </div>
                </div>
              </td>
              <td className="px-3 py-3 text-right text-muted-foreground">
                {r.zeroDose.toLocaleString("en-US")}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RankingTable({ rows, loading }: { rows: CoverageRow[]; loading: boolean }) {
  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-9 w-full" />
        ))}
      </div>
    );
  }
  if (rows.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No region data available.</p>;
  }
  return (
    <div className="-mx-2 overflow-x-auto">
      <table className="w-full min-w-[360px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs font-medium text-muted-foreground">
            <th className="w-8 px-3 py-2.5 font-medium">#</th>
            <th className="px-3 py-2.5 font-medium">Region</th>
            <th className="px-3 py-2.5 font-medium">Coverage</th>
            <th className="px-3 py-2.5 text-right font-medium">Zero-Dose</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id} className="border-b border-border/60 transition-colors hover:bg-muted/40">
              <td className="px-3 py-3 text-muted-foreground">{i + 1}</td>
              <td className="px-3 py-3 font-medium text-foreground">{r.name}</td>
              <td className="px-3 py-3">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "w-9 shrink-0 text-sm font-medium",
                      r.coverage >= 75
                        ? "text-success"
                        : r.coverage >= 50
                          ? "text-warning"
                          : "text-destructive",
                    )}
                  >
                    {r.coverage}%
                  </span>
                  <div className="h-2 w-full max-w-24 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${r.coverage}%`,
                        backgroundColor: TONE_COLOR[coverageTone(r.coverage)],
                      }}
                    />
                  </div>
                </div>
              </td>
              <td className="px-3 py-3 text-right text-muted-foreground">
                {r.zeroDose.toLocaleString("en-US")}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
