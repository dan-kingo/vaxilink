import type { FeedbackPriority, FeedbackStatus } from "@/types/models";

// --- Status -----------------------------------------------------------------

export type StatusMeta = { label: string; badgeClass: string; dotClass: string };

export const STATUS_META: Record<FeedbackStatus, StatusMeta> = {
  new: {
    label: "New",
    badgeClass: "bg-primary/10 text-primary",
    dotClass: "bg-primary",
  },
  pending: {
    label: "Pending",
    badgeClass: "bg-warning/10 text-warning",
    dotClass: "bg-warning",
  },
  in_progress: {
    label: "In Progress",
    badgeClass: "bg-[var(--chart-2)]/10 text-[var(--chart-2)]",
    dotClass: "bg-[var(--chart-2)]",
  },
  resolved: {
    label: "Resolved",
    badgeClass: "bg-success/10 text-success",
    dotClass: "bg-success",
  },
};

export const STATUS_ORDER: FeedbackStatus[] = ["new", "pending", "in_progress", "resolved"];

// --- Priority ---------------------------------------------------------------

export type PriorityMeta = { label: string; badgeClass: string; dotClass: string };

export const PRIORITY_META: Record<FeedbackPriority, PriorityMeta> = {
  high: { label: "High", badgeClass: "bg-destructive/10 text-destructive", dotClass: "bg-destructive" },
  medium: { label: "Medium", badgeClass: "bg-warning/10 text-warning", dotClass: "bg-warning" },
  low: { label: "Low", badgeClass: "bg-muted text-muted-foreground", dotClass: "bg-muted-foreground" },
};

export const PRIORITY_ORDER: FeedbackPriority[] = ["high", "medium", "low"];

// --- Category ---------------------------------------------------------------

/** Soft tinted badge per known category, with a neutral fallback. */
const CATEGORY_BADGES: Record<string, string> = {
  "Vaccine Supply": "bg-[var(--chart-1)]/10 text-[var(--chart-1)]",
  "Health Education": "bg-success/10 text-success",
  "Service Delivery": "bg-[var(--chart-2)]/10 text-[var(--chart-2)]",
  Infrastructure: "bg-warning/10 text-warning",
  Immunization: "bg-primary/10 text-primary",
  "General Feedback": "bg-[var(--chart-5)]/10 text-[var(--chart-5)]",
};

export function categoryBadgeClass(category: string): string {
  return CATEGORY_BADGES[category] ?? "bg-muted text-muted-foreground";
}

/** Distinct, stable category list for the filter dropdown. */
export const FEEDBACK_CATEGORIES = [
  "Vaccine Supply",
  "Health Education",
  "Service Delivery",
  "Infrastructure",
  "Immunization",
  "General Feedback",
];

// --- Formatters -------------------------------------------------------------

/** Human reference like "FB-2025-0001248". */
export function formatReference(reference: number, createdAt: string): string {
  const year = new Date(createdAt).getFullYear() || new Date().getFullYear();
  return `FB-${year}-${String(reference).padStart(7, "0")}`;
}

export function formatFeedbackDate(iso: string): { date: string; time: string } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: "—", time: "" };
  return {
    date: d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    time: d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
  };
}

export function formatDateTime(iso: string): string {
  const { date, time } = formatFeedbackDate(iso);
  return time ? `${date} ${time}` : date;
}

export function formatFileSize(bytes: number): string {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / Math.pow(1024, i);
  return `${value.toFixed(value >= 10 || i === 0 ? 0 : 1)} ${units[i]}`;
}

export function formatLocation(
  location: { kebele: string | null; woreda: string | null; region: string | null } | null,
): { primary: string | null; secondary: string | null } {
  if (!location) return { primary: null, secondary: null };
  const secondaryParts = [location.woreda, location.region].filter(Boolean);
  return {
    primary: location.kebele ?? location.woreda ?? null,
    secondary: secondaryParts.length ? secondaryParts.join(", ") : null,
  };
}
