"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";

type TrendPoint = { month: string; coverage: number };

/** National coverage trend — line with point labels over a soft fill. */
export function CoverageTrendChart({ data }: { data: TrendPoint[] }) {
  return (
    <div className="w-full">
      <p className="mb-1 text-xs text-muted-foreground">Coverage (%)</p>
      <div className="h-64 w-full sm:h-72">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 24, right: 16, left: -12, bottom: 0 }}
          >
            <defs>
              <linearGradient id="coverageFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2563eb" stopOpacity={0.18} />
                <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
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
              tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
              dy={8}
            />
            <YAxis
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
              tickFormatter={(v) => `${v}%`}
              width={44}
            />
            <Area
              type="monotone"
              dataKey="coverage"
              stroke="#2563eb"
              strokeWidth={2.5}
              fill="url(#coverageFill)"
              dot={{ r: 4, fill: "#2563eb", strokeWidth: 0 }}
              activeDot={{ r: 5 }}
            >
              <LabelList
                dataKey="coverage"
                position="top"
                offset={12}
                formatter={(v) => (v == null ? "" : `${v}%`)}
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  fill: "var(--color-foreground)",
                }}
              />
            </Area>
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-1 flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#2563eb]" />
          National Coverage (%)
        </span>
      </div>
    </div>
  );
}
