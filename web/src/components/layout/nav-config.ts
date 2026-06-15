import {
  BarChart3,
  Bell,
  BookOpen,
  LayoutDashboard,
  MessageSquare,
  Settings,
  Target,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Optional notification count rendered as a badge. */
  badge?: number;
};

/**
 * Primary navigation shown in the dashboard sidebar. Mirrors the sections from
 * the product design (Dashboard → Settings).
 */
export const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Coverage Analytics", href: "/coverage-analytics", icon: BarChart3 },
  { label: "Zero-Dose Monitoring", href: "/zero-dose", icon: Target },
  { label: "Children Registry", href: "/children", icon: Users },
  { label: "HEW Management", href: "/hews", icon: UserCog },
  { label: "Education Content", href: "/education", icon: BookOpen },
  { label: "Feedback", href: "/feedback", icon: MessageSquare, badge: 12 },
  { label: "Notifications", href: "/notifications", icon: Bell, badge: 5 },
  { label: "Settings", href: "/settings", icon: Settings },
];
