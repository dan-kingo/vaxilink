import type { ContentWorkflowStage } from "@/types/models";

// --- Categories -------------------------------------------------------------

const CATEGORY_BADGES: Record<string, string> = {
  Immunization: "bg-primary/10 text-primary",
  "Child Health": "bg-success/10 text-success",
  WASH: "bg-[var(--chart-2)]/10 text-[var(--chart-2)]",
  Nutrition: "bg-warning/10 text-warning",
  "Disease Prevention": "bg-[var(--chart-5)]/10 text-[var(--chart-5)]",
  "Family Health": "bg-[var(--chart-1)]/10 text-[var(--chart-1)]",
};

/** Donut/legend color per category (solid, for charts and dots). */
export const CATEGORY_COLORS: Record<string, string> = {
  Immunization: "var(--chart-3)",
  "Child Health": "var(--chart-4)",
  WASH: "var(--chart-2)",
  Nutrition: "var(--chart-1)",
  "Disease Prevention": "var(--chart-5)",
  "Family Health": "var(--primary)",
};

const FALLBACK_COLOR = "var(--muted-foreground)";

export function categoryBadgeClass(category: string | null): string {
  if (!category) return "bg-muted text-muted-foreground";
  return CATEGORY_BADGES[category] ?? "bg-muted text-muted-foreground";
}

export function categoryColor(category: string): string {
  return CATEGORY_COLORS[category] ?? FALLBACK_COLOR;
}

export const CONTENT_CATEGORIES = [
  "Immunization",
  "Child Health",
  "WASH",
  "Nutrition",
  "Disease Prevention",
  "Family Health",
];

export const CONTENT_LANGUAGES = ["English", "Amharic", "Oromiffa", "Tigrinya", "Somali"];

// --- Workflow ---------------------------------------------------------------

export const WORKFLOW_META: Record<ContentWorkflowStage, { label: string }> = {
  draft: { label: "Draft Created" },
  under_review: { label: "Under Review" },
  approved: { label: "Approved" },
  published: { label: "Published" },
};

export const WORKFLOW_ORDER: ContentWorkflowStage[] = [
  "draft",
  "under_review",
  "approved",
  "published",
];

// --- Formatters -------------------------------------------------------------

export function formatContentDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return `${d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })} at ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
}

export function formatViews(views: number): string {
  return views.toLocaleString();
}

export function formatFileSize(bytes: number): string {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / Math.pow(1024, i);
  return `${value.toFixed(value >= 10 || i === 0 ? 0 : 1)} ${units[i]}`;
}

/** Slugify a title for the create form (lowercase, dash-separated). */
export function slugify(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 120);
}
