import {
  Baby,
  MessageSquare,
  ShieldAlert,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

import type {
  NotificationCategory,
  NotificationPriority,
} from "@/types/models";

export type CategoryMeta = {
  label: string;
  icon: LucideIcon;
  /** Soft tinted background + icon color for the leading avatar. */
  iconClass: string;
  /** Badge styling used in the feed's Category column. */
  badgeClass: string;
};

export const CATEGORY_META: Record<NotificationCategory, CategoryMeta> = {
  coverage: {
    label: "Coverage Alerts",
    icon: TrendingUp,
    iconClass: "bg-success/10 text-success",
    badgeClass: "bg-success/10 text-success",
  },
  zero_dose: {
    label: "Zero-Dose Alerts",
    icon: Baby,
    iconClass: "bg-warning/10 text-warning",
    badgeClass: "bg-warning/10 text-warning",
  },
  feedback: {
    label: "Feedback Alerts",
    icon: MessageSquare,
    iconClass: "bg-[var(--chart-5)]/10 text-[var(--chart-5)]",
    badgeClass: "bg-[var(--chart-5)]/10 text-[var(--chart-5)]",
  },
  system: {
    label: "System Alerts",
    icon: ShieldAlert,
    iconClass: "bg-destructive/10 text-destructive",
    badgeClass: "bg-destructive/10 text-destructive",
  },
};

/** Sidebar order — All first, then each category. */
export const CATEGORY_ORDER: NotificationCategory[] = [
  "coverage",
  "zero_dose",
  "feedback",
  "system",
];

export type PriorityMeta = {
  label: string;
  dotClass: string;
  textClass: string;
};

export const PRIORITY_META: Record<NotificationPriority, PriorityMeta> = {
  high: { label: "High", dotClass: "bg-destructive", textClass: "text-destructive" },
  medium: { label: "Medium", dotClass: "bg-warning", textClass: "text-warning" },
  low: { label: "Low", dotClass: "bg-primary", textClass: "text-primary" },
};

/** Compact, locale-aware "May 20, 2025 · 10:24 AM" formatter for the feed. */
export function formatNotificationDate(iso: string): { date: string; time: string } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: "—", time: "" };
  return {
    date: d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
    time: d.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    }),
  };
}
