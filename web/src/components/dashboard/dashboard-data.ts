// Static fallback data for the dashboard. These are swapped out by the live
// analytics hooks (use-dashboard-data) when the backend API is available.

export type Tone = "primary" | "success" | "warning" | "destructive";

export const PERIOD_OPTIONS = [
  "May 1 – May 31, 2025",
  "Apr 1 – Apr 30, 2025",
  "Mar 1 – Mar 31, 2025",
  "Q1 2025 (Jan – Mar)",
  "Year 2025",
];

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

/** Normalises a region name for matching API names against the GeoJSON. */
export function normalizeRegion(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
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
