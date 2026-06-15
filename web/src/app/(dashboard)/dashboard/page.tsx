"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ShieldCheck, Syringe, Target, Users } from "lucide-react";

import { StatCard } from "@/components/dashboard/stat-card";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { usePageHeader } from "@/hooks/use-page-header";

const coverageTrend = [
  { month: "Jan", coverage: 78 },
  { month: "Feb", coverage: 80 },
  { month: "Mar", coverage: 82 },
  { month: "Apr", coverage: 81 },
  { month: "May", coverage: 85 },
  { month: "Jun", coverage: 86 },
];

const regions = [
  { name: "Addis Ababa", coverage: 94, children: "24,512" },
  { name: "Oromia", coverage: 88, children: "41,203" },
  { name: "Amhara", coverage: 85, children: "33,870" },
  { name: "Tigray", coverage: 79, children: "12,440" },
  { name: "SNNPR", coverage: 72, children: "18,905" },
];

const activity = [
  { title: "New child registered", meta: "Addis Ababa · 5 min ago", tone: "bg-primary" },
  { title: "HEW activity completed", meta: "Oromia · 22 min ago", tone: "bg-success" },
  { title: "Coverage report exported", meta: "Amhara · 1 hr ago", tone: "bg-warning" },
  { title: "Zero-dose child flagged", meta: "Tigray · 2 hr ago", tone: "bg-destructive" },
];

export default function DashboardPage() {
  usePageHeader(
    "National Vaccination Dashboard",
    "Overview of vaccination coverage and child-health indicators",
  );

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Registered Children"
          value="125,482"
          icon={Users}
          tone="primary"
          change={4.2}
        />
        <StatCard
          label="Vaccination Coverage"
          value="86%"
          icon={ShieldCheck}
          tone="success"
          change={2.1}
        />
        <StatCard
          label="Zero-Dose Children"
          value="3,245"
          icon={Target}
          tone="warning"
          change={-1.4}
        />
        <StatCard
          label="Defaulters"
          value="5,420"
          icon={Syringe}
          tone="destructive"
          change={-0.8}
        />
      </div>

      {/* Trend + regional */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Vaccination Coverage Trend</CardTitle>
            <CardDescription>Monthly national coverage rate</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={coverageTrend}
                  margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="coverageFill" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="5%"
                        stopColor="var(--color-primary)"
                        stopOpacity={0.35}
                      />
                      <stop
                        offset="95%"
                        stopColor="var(--color-primary)"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--color-border)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="month"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 12, fill: "var(--color-muted-foreground)" }}
                  />
                  <YAxis
                    domain={[60, 100]}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 12, fill: "var(--color-muted-foreground)" }}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid var(--color-border)",
                      fontSize: 12,
                    }}
                    formatter={(value) => [`${value}%`, "Coverage"]}
                  />
                  <Area
                    type="monotone"
                    dataKey="coverage"
                    stroke="var(--color-primary)"
                    strokeWidth={2.5}
                    fill="url(#coverageFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Regional Performance</CardTitle>
            <CardDescription>Coverage by region</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {regions.map((region) => (
              <div key={region.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-foreground">
                    {region.name}
                  </span>
                  <span className="text-muted-foreground">{region.coverage}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${region.coverage}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  {region.children} children
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Recent activity */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>Latest events across regions</CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-border">
          {activity.map((item) => (
            <div key={item.title} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <span className={`size-2.5 shrink-0 rounded-full ${item.tone}`} />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">
                  {item.title}
                </p>
                <p className="truncate text-xs text-muted-foreground">{item.meta}</p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
