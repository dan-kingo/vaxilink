import {
  BookLock,
  Database,
  FileBarChart,
  Settings2,
  Users,
  type LucideIcon,
} from "lucide-react";

import type { LanguageCode } from "@/store/preferencesStore";

// --- Role & permissions (no permissions API yet — illustrative of the admin role) ---

export type Permission = {
  label: string;
  description: string;
  icon: LucideIcon;
};

export const ROLE_PERMISSIONS: Permission[] = [
  {
    label: "User Management",
    description: "Create and manage HEW & caregiver accounts",
    icon: Users,
  },
  {
    label: "System Configuration",
    description: "Configure modules and platform settings",
    icon: Settings2,
  },
  {
    label: "Data Access & Export",
    description: "View and export program data",
    icon: Database,
  },
  {
    label: "Reports & Analytics",
    description: "Access coverage and performance reports",
    icon: FileBarChart,
  },
  {
    label: "Audit Logs Access",
    description: "Review security and activity logs",
    icon: BookLock,
  },
];

// --- Audit chrome (static — there is no audit API; shown as a UX placeholder) ---

export type LoginStatus = "current" | "success" | "failed";

export type LoginActivity = {
  id: string;
  device: string;
  ip: string;
  time: string;
  status: LoginStatus;
};

export const RECENT_LOGIN_ACTIVITY: LoginActivity[] = [
  {
    id: "1",
    device: "Chrome on Windows",
    ip: "192.104.23.10",
    time: "Today, 10:24 AM",
    status: "current",
  },
  {
    id: "2",
    device: "Chrome on Windows",
    ip: "192.104.23.10",
    time: "Yesterday, 03:15 PM",
    status: "success",
  },
  {
    id: "3",
    device: "Safari on iOS",
    ip: "192.104.23.11",
    time: "May 18, 09:42 AM",
    status: "success",
  },
  {
    id: "4",
    device: "Chrome on Windows",
    ip: "41.207.6.40",
    time: "May 17, 08:10 PM",
    status: "failed",
  },
];

export type SystemAction = {
  id: string;
  title: string;
  detail: string;
  time: string;
};

export const RECENT_SYSTEM_ACTIONS: SystemAction[] = [
  {
    id: "1",
    title: "Exported Coverage Report",
    detail: "Oromia Region",
    time: "Today, 10:20 AM",
  },
  {
    id: "2",
    title: "Updated User Role",
    detail: "HEW · Selam Tesfaye",
    time: "Yesterday, 04:35 PM",
  },
  {
    id: "3",
    title: "Created Health Education Content",
    detail: "Immunization basics",
    time: "May 19, 02:15 PM",
  },
  {
    id: "4",
    title: "Modified System Settings",
    detail: "Notification channels",
    time: "May 19, 11:10 AM",
  },
];

// --- Preference option lists ---

export const LANGUAGE_OPTIONS: { value: LanguageCode; label: string }[] = [
  { value: "en-US", label: "English (US)" },
  { value: "am-ET", label: "Amharic · አማርኛ" },
  { value: "om-ET", label: "Afaan Oromoo" },
  { value: "ti-ET", label: "Tigrinya · ትግርኛ" },
];

export const TIMEZONE_OPTIONS: { value: string; label: string }[] = [
  { value: "Africa/Addis_Ababa", label: "(UTC+03:00) Addis Ababa" },
  { value: "Africa/Nairobi", label: "(UTC+03:00) Nairobi" },
  { value: "UTC", label: "(UTC+00:00) Coordinated Universal Time" },
  { value: "Europe/London", label: "(UTC+00:00) London" },
];

export function languageLabel(code: LanguageCode): string {
  return LANGUAGE_OPTIONS.find((o) => o.value === code)?.label ?? code;
}

export function timezoneLabel(value: string): string {
  return TIMEZONE_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

/** Maps the backend role to the human label shown across the settings page. */
export const ROLE_LABELS: Record<string, string> = {
  admin: "Super Administrator",
  hew: "Health Extension Worker",
  caregiver: "Caregiver",
};
