// Static fallback data for the dashboard. These are swapped out by the live
// analytics hooks (use-dashboard-data) when the backend API is available.

/** Parse a period label like "May 1 – May 31, 2025" into ISO date strings. */
export function parsePeriodRange(period: string): { start_date: string; end_date: string } | null {
  // Handle "Q1 2025 (Jan – Mar)" style
  const quarterMatch = period.match(/^Q([1-4])\s+(\d{4})/);
  if (quarterMatch) {
    const year = parseInt(quarterMatch[2], 10);
    const q = parseInt(quarterMatch[1], 10);
    const startMonth = (q - 1) * 3;
    const endMonth = startMonth + 2;
    const start = new Date(year, startMonth, 1);
    const end = new Date(year, endMonth + 1, 0, 23, 59, 59);
    return { start_date: start.toISOString(), end_date: end.toISOString() };
  }

  // Handle "Year 2025" style
  const yearMatch = period.match(/^Year\s+(\d{4})$/);
  if (yearMatch) {
    const year = parseInt(yearMatch[1], 10);
    const start = new Date(year, 0, 1);
    const end = new Date(year, 11, 31, 23, 59, 59);
    return { start_date: start.toISOString(), end_date: end.toISOString() };
  }

  // Handle "May 1 – May 31, 2025" style
  const rangeMatch = period.match(
    /^(\w+)\s+(\d+)\s*–\s*(\w+)\s+(\d+),\s*(\d{4})$/,
  );
  if (rangeMatch) {
    const [, startMonth,, _endMonthLabel, endDay, yearStr] = rangeMatch;
    const year = parseInt(yearStr, 10);
    const start = new Date(`${startMonth} 1, ${year}`);
    const end = new Date(`${startMonth} ${endDay}, ${year}`);
    end.setHours(23, 59, 59);
    if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
      return { start_date: start.toISOString(), end_date: end.toISOString() };
    }
  }

  return null;
}

export type Tone = "primary" | "success" | "warning" | "destructive";

/** Generate period options dynamically based on the current date. */
export function getPeriodOptions(): string[] {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth(); // 0-indexed

  const monthName = (month: number) =>
    new Date(y, month).toLocaleString("en-US", { month: "short" });

  const curMonth = monthName(m);
  const prevMonth = monthName(m - 1);
  const prevPrevMonth = monthName(m - 2);
  const daysInMonth = (month: number) => new Date(y, month + 1, 0).getDate();

  const curDays = daysInMonth(m);
  const prevDays = daysInMonth(m - 1);
  const prevPrevDays = daysInMonth(m - 2);

  const curQ = Math.floor(m / 3) + 1;
  const curQStartMonth = (curQ - 1) * 3;
  const curQStartLabel = monthName(curQStartMonth);
  const curQEndLabel = monthName(curQStartMonth + 2);

  return [
    `${curMonth} 1 – ${curMonth} ${curDays}, ${y}`,
    `${prevMonth} 1 – ${prevMonth} ${prevDays}, ${y}`,
    `${prevPrevMonth} 1 – ${prevPrevMonth} ${prevPrevDays}, ${y}`,
    `Q${curQ} ${y} (${curQStartLabel} – ${curQEndLabel})`,
    `Year ${y}`,
  ];
}

/** Static alias for backwards compatibility (deprecated). */
export const PERIOD_OPTIONS = getPeriodOptions();

export const coverageTrend = [
  { month: "Dec 2024", coverage: 72 },
  { month: "Jan 2025", coverage: 74 },
  { month: "Feb 2025", coverage: 76 },
  { month: "Mar 2025", coverage: 79 },
  { month: "Apr 2025", coverage: 82 },
  { month: "May 2025", coverage: 86 },
];

export const NATIONAL_AVERAGE = 86;

// Choropleth + progress-bar buckets used by the map legend, the regional table,
// and the sparklines. Colours are fixed hex (not theme tokens) so they read the
// same inside the SVG map regardless of light/dark mode.
export const COVERAGE_LEGEND = [
  { label: "90 and above", color: "#16a34a", min: 90 },
  { label: "75 – 89%", color: "#86efac", min: 75 },
  { label: "50 – 74%", color: "#fbbf24", min: 50 },
  { label: "Below 50%", color: "#f87171", min: 0 },
] as const;

/** Returns the choropleth fill colour for a coverage percentage. */
export function coverageColor(pct: number): string {
  return (COVERAGE_LEGEND.find((b) => pct >= b.min) ?? COVERAGE_LEGEND[3]).color;
}

/** Solid colours for sparklines / progress bars, keyed by tone. */
export const TONE_COLOR: Record<Tone, string> = {
  primary: "#2563eb",
  success: "#16a34a",
  warning: "#f59e0b",
  destructive: "#ef4444",
};

/** Maps a coverage percentage to a progress-bar tone. */
export function coverageTone(pct: number): Tone {
  if (pct >= 75) return "success";
  if (pct >= 50) return "warning";
  return "destructive";
}

// The DB (backend/supabase/seeds/01_regions.sql) and the map GeoJSON
// (public/ethiopia-regions.geojson) spell several regions differently. Map each
// normalised DB spelling onto the normalised GeoJSON spelling so coverage data
// lines up with the right shape. Keys/values are already normalised (lowercase,
// alphanumerics only).
const REGION_ALIASES: Record<string, string> = {
  oromiya: "oromia",
  somale: "somali",
  somalekillil: "somali",
  snnp: "snnpr",
  gambella: "gambela",
  addisabeba: "addisababa",
  dredewa: "diredawa",
};

/** Normalises a region name for matching API names against the GeoJSON. */
export function normalizeRegion(name: string): string {
  const base = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  return REGION_ALIASES[base] ?? base;
}

// Coverage per region, keyed by the `name` in public/ethiopia-regions.geojson.
export const regionCoverage: Record<string, number> = {
  Tigray: 92,
  Amhara: 89,
  Oromia: 85,
  SNNPR: 81,
  Afar: 74,
  Somali: 48,
  "Benishangul-Gumuz": 77,
  Gambela: 71,
  Harari: 90,
  "Addis Ababa": 95,
  "Dire Dawa": 88,
};

export type RegionRow = {
  rank: number;
  region: string;
  coverage: number;
  zeroDose: number;
  defaulters: number;
  // Sparkline points (relative values) + tone.
  trend: number[];
  trendTone: Tone;
};

export const regionRanking: RegionRow[] = [
  { rank: 1, region: "Tigray", coverage: 92, zeroDose: 312, defaulters: 520, trend: [70, 74, 78, 83, 88, 92], trendTone: "success" },
  { rank: 2, region: "Amhara", coverage: 89, zeroDose: 456, defaulters: 712, trend: [72, 75, 79, 82, 86, 89], trendTone: "success" },
  { rank: 3, region: "Oromia", coverage: 85, zeroDose: 1245, defaulters: 2015, trend: [70, 73, 76, 80, 83, 85], trendTone: "success" },
  { rank: 4, region: "SNNPR", coverage: 81, zeroDose: 578, defaulters: 945, trend: [68, 71, 74, 77, 79, 81], trendTone: "success" },
  { rank: 5, region: "Afar", coverage: 74, zeroDose: 289, defaulters: 512, trend: [70, 71, 73, 72, 74, 74], trendTone: "warning" },
  { rank: 6, region: "Somali", coverage: 48, zeroDose: 365, defaulters: 716, trend: [60, 56, 53, 51, 49, 48], trendTone: "destructive" },
  { rank: 7, region: "Benishangul-Gumuz", coverage: 77, zeroDose: 186, defaulters: 345, trend: [68, 70, 72, 74, 76, 77], trendTone: "success" },
  { rank: 8, region: "Gambela", coverage: 71, zeroDose: 148, defaulters: 255, trend: [66, 67, 68, 70, 70, 71], trendTone: "warning" },
  { rank: 9, region: "Harari", coverage: 90, zeroDose: 66, defaulters: 98, trend: [80, 83, 85, 87, 89, 90], trendTone: "success" },
];

export type ActivityItem = {
  id: string;
  title: string;
  detail: string;
  time: string;
  tone: Tone;
  icon: "child" | "hew" | "coverage" | "alert";
};

export const recentActivity: ActivityItem[] = [
  {
    id: "1",
    title: "New child registered: Abebe Kebede",
    detail: "Bole Kebele 03, Addis Ababa",
    time: "2 mins ago",
    tone: "primary",
    icon: "child",
  },
  {
    id: "2",
    title: "HEW activity completed",
    detail: "Selamawit Tesfaye completed 12 home visits",
    time: "15 mins ago",
    tone: "success",
    icon: "hew",
  },
  {
    id: "3",
    title: "Coverage update",
    detail: "SNNPR region coverage increased to 85%",
    time: "30 mins ago",
    tone: "warning",
    icon: "coverage",
  },
  {
    id: "4",
    title: "New HEW onboarded: Hana Abebe",
    detail: "HEW ID: HEW-2025-0892",
    time: "1 hour ago",
    tone: "primary",
    icon: "hew",
  },
  {
    id: "5",
    title: "High zero-dose alert",
    detail: "Afar region zero-dose count increased by 18%",
    time: "2 hours ago",
    tone: "destructive",
    icon: "alert",
  },
];
