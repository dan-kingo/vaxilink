"use client";

import { useState } from "react";

import {
  AlertTriangle,
  Baby,
  BarChart3,
  ChevronRight,
  Info,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";

import { CoverageTrendChart } from "@/components/dashboard/coverage-trend-chart";
import {
  COVERAGE_LEGEND,
  TONE_COLOR,
  getPeriodOptions,
  type ActivityItem,
  type Tone,
} from "@/components/dashboard/dashboard-data";
import { EthiopiaMap } from "@/components/dashboard/ethiopia-map";
import { Sparkline } from "@/components/dashboard/sparkline";
import { StatCard } from "@/components/dashboard/stat-card";
import { useDashboardData } from "@/components/dashboard/use-dashboard-data";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { usePageHeader } from "@/hooks/use-page-header";
import { cn } from "@/lib/utils";

const activityIcon: Record<ActivityItem["icon"], typeof Baby> = {
  child: Baby,
  hew: UserPlus,
  coverage: BarChart3,
  alert: AlertTriangle,
};

const toneBg: Record<Tone, string> = {
  primary: "bg-primary/10 text-primary",
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  destructive: "bg-destructive/10 text-destructive",
};

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="flex items-center gap-1.5 text-base font-semibold text-foreground">
      {children}
      <Info className="size-3.5 text-muted-foreground/60" />
    </h2>
  );
}

export default function DashboardPage() {
  usePageHeader(
    "National Vaccination Dashboard",
    "Overview of vaccination coverage and child health indicators",
  );

  const periodOptions = getPeriodOptions();
  const [period, setPeriod] = useState(periodOptions[0]);
  const [trendPeriod, setTrendPeriod] = useState<"monthly" | "quarterly" | "yearly">("monthly");
  const { stats, regionCoverage, ranking, nationalAverage, coverageTrend, recentActivity } =
    useDashboardData(period, trendPeriod);

  return (
    <div className="space-y-6">
      {/* Period selector row */}
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-full bg-card sm:w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {periodOptions.map((p) => (
              <SelectItem key={p} value={p}>
                {p}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Registered Children"
          value={stats.totalChildren}
          icon={Users}
          tone="primary"
          change={4.2}
          changeLabel="vs Apr 1 – Apr 30"
        />
        <StatCard
          label="Vaccination Coverage"
          value={stats.coverage}
          icon={ShieldCheck}
          tone="success"
          change={3.8}
          changeLabel="vs Apr 1 – Apr 30"
        />
        <StatCard
          label="Zero-Dose Children"
          value={stats.zeroDose}
          icon={Baby}
          tone="warning"
          change={-6.1}
          changeLabel="vs Apr 1 – Apr 30"
        />
        <StatCard
          label="Defaulters"
          value={stats.defaulters}
          icon={AlertTriangle}
          tone="destructive"
          change={-2.3}
          changeLabel="vs Apr 1 – Apr 30"
        />
      </div>

      {/* Trend + regional map */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        {/* Coverage trend */}
        <Card className="lg:col-span-3">
          <CardContent className="space-y-4 p-5">
            <div className="flex items-center justify-between gap-3">
              <SectionTitle>Vaccination Coverage Trend</SectionTitle>
              <Select
                value={trendPeriod}
                onValueChange={(v) => setTrendPeriod(v as "monthly" | "quarterly" | "yearly")}
              >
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
            <CoverageTrendChart data={coverageTrend} />
          </CardContent>
        </Card>

        {/* Regional coverage performance map */}
        <Card className="lg:col-span-2">
          <CardContent className="space-y-4 p-5">
            <div className="flex items-center justify-between gap-3">
              <SectionTitle>Regional Coverage Performance</SectionTitle>
              <Select defaultValue="Coverage (%)">
                <SelectTrigger className="w-36" size="sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Coverage (%)">Coverage (%)</SelectItem>
                  <SelectItem value="Zero-Dose">Zero-Dose</SelectItem>
                  <SelectItem value="Defaulters">Defaulters</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <EthiopiaMap coverage={regionCoverage} />
              </div>

              <div className="shrink-0 space-y-2.5">
                {COVERAGE_LEGEND.map((bucket) => (
                  <div key={bucket.label} className="flex items-center gap-2">
                    <span
                      className="size-3 rounded-full"
                      style={{ backgroundColor: bucket.color }}
                    />
                    <span className="text-xs text-muted-foreground">
                      {bucket.label}
                    </span>
                  </div>
                ))}
                <div className="pt-2">
                  <p className="text-xs text-muted-foreground">National Average</p>
                  <p className="text-2xl font-bold text-primary">
                    {nationalAverage}%
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Ranking + recent activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        {/* Regional performance ranking */}
        <Card className="lg:col-span-3">
          <CardContent className="space-y-4 p-5">
            <SectionTitle>Regional Performance Ranking</SectionTitle>

            <div className="-mx-2 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-8">#</TableHead>
                    <TableHead>Region</TableHead>
                    <TableHead className="min-w-40">
                      Vaccination Coverage %
                    </TableHead>
                    <TableHead className="text-right">Zero-Dose Count</TableHead>
                    <TableHead className="text-right">Defaulters</TableHead>
                    <TableHead className="text-right">Trend</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ranking.map((row) => (
                    <TableRow key={row.region}>
                      <TableCell className="text-muted-foreground">
                        {row.rank}
                      </TableCell>
                      <TableCell className="font-medium text-foreground">
                        {row.region}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="w-9 shrink-0 text-sm font-medium text-foreground">
                            {row.coverage}%
                          </span>
                          <div className="h-2 w-full max-w-28 overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${row.coverage}%`,
                                backgroundColor: TONE_COLOR[row.trendTone],
                              }}
                            />
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-right text-foreground">
                        {row.zeroDose.toLocaleString("en-US")}
                      </TableCell>
                      <TableCell className="text-right text-foreground">
                        {row.defaulters.toLocaleString("en-US")}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end">
                          <Sparkline
                            points={row.trend}
                            tone={row.trendTone}
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <button className="flex w-full items-center justify-center gap-1 text-sm font-medium text-primary hover:underline">
              View All Regions <ChevronRight className="size-4" />
            </button>
          </CardContent>
        </Card>

        {/* Recent activity */}
        <Card className="lg:col-span-2">
          <CardContent className="space-y-4 p-5">
            <div className="flex items-center justify-between">
              <SectionTitle>Recent Activity</SectionTitle>
              <button className="text-sm font-medium text-primary hover:underline">
                View All
              </button>
            </div>

            <div className="space-y-1">
              {recentActivity.map((item) => {
                const Icon = activityIcon[item.icon];
                return (
                  <div
                    key={item.id}
                    className="flex items-start gap-3 rounded-lg py-2.5"
                  >
                    <span
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-full",
                        toneBg[item.tone],
                      )}
                    >
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground">
                        {item.title}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {item.detail}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {item.time}
                    </span>
                  </div>
                );
              })}
            </div>

            <button className="flex w-full items-center justify-center gap-1 text-sm font-medium text-primary hover:underline">
              View All Activities <ChevronRight className="size-4" />
            </button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
