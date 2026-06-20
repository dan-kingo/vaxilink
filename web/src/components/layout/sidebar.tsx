"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronsLeft, PanelLeftOpen } from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { useFeedbackStats } from "@/hooks/use-feedback";
import { useUnreadNotificationCount } from "@/hooks/use-notifications";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "./nav-config";

type SidebarNavProps = {
  /** Called after a nav link is clicked — used to close the mobile drawer. */
  onNavigate?: () => void;
  /** Render the compact icon-only rail (desktop only). */
  collapsed?: boolean;
  /** Toggle handler for the in-sidebar collapse button. */
  onToggle?: () => void;
  className?: string;
};

/**
 * Reusable dashboard sidebar. Rendered as a fixed rail on desktop (expandable or
 * collapsed to icons) and inside a slide-over Sheet on mobile, so the markup
 * lives here once and is shared.
 */
export function SidebarNav({
  onNavigate,
  collapsed = false,
  onToggle,
  className,
}: SidebarNavProps) {
  const pathname = usePathname();
  const { data: unreadCount } = useUnreadNotificationCount();
  const { data: feedbackStats } = useFeedbackStats();

  return (
    <div
      className={cn(
        "flex h-full flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200",
        collapsed ? "w-16" : "w-64",
        className,
      )}
    >
      {/* Brand */}
      <div
        className={cn(
          "flex h-16 items-center border-b border-sidebar-border",
          collapsed ? "justify-center px-2" : "justify-between px-5",
        )}
      >
        {collapsed ? (
          // The compact mark doubles as the expand control when collapsed, so
          // there's always an in-rail way to reopen the sidebar.
          onToggle ? (
            <button
              type="button"
              onClick={onToggle}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="group/expand relative flex size-10 items-center justify-center rounded-lg transition-colors hover:bg-sidebar-accent/60"
            >
              <Logo iconOnly size={28} className="group-hover/expand:opacity-0" />
              <PanelLeftOpen className="absolute size-5 text-sidebar-primary opacity-0 transition-opacity group-hover/expand:opacity-100" />
            </button>
          ) : (
            <Logo href="/dashboard" iconOnly size={28} />
          )
        ) : (
          <Logo href="/dashboard" showSubtitle size={26} />
        )}
        {onToggle && !collapsed ? (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onToggle}
            aria-label="Collapse sidebar"
            className="text-muted-foreground"
          >
            <ChevronsLeft className="size-4" />
          </Button>
        ) : null}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          // Notifications shows live unread count; Feedback shows pending count.
          const badge =
            item.href === "/notifications"
              ? unreadCount
              : item.href === "/feedback"
                ? feedbackStats?.pending
                : item.badge;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              title={collapsed ? item.label : undefined}
              className={cn(
                "group flex items-center rounded-lg text-sm font-medium transition-colors",
                collapsed ? "justify-center px-0 py-2.5" : "gap-3 px-3 py-2.5",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
              )}
            >
              <span className="relative flex shrink-0">
                <Icon
                  className={cn(
                    "size-5",
                    active
                      ? "text-sidebar-primary"
                      : "text-muted-foreground group-hover:text-sidebar-primary",
                  )}
                />
                {/* Collapsed: badge becomes a dot on the icon */}
                {collapsed && badge ? (
                  <span className="absolute -top-1 -right-1 size-2 rounded-full bg-destructive ring-2 ring-sidebar" />
                ) : null}
              </span>

              {!collapsed ? (
                <>
                  <span className="flex-1 truncate">{item.label}</span>
                  {badge ? (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[11px] font-semibold text-white">
                      {badge}
                    </span>
                  ) : null}
                </>
              ) : null}
            </Link>
          );
        })}
      </nav>

      {/* System status */}
      <div className="border-t border-sidebar-border p-4">
        {collapsed ? (
          <div
            className="flex justify-center"
            title="All systems operational · 99.9%"
          >
            <span className="size-2.5 rounded-full bg-success" />
          </div>
        ) : (
          <div className="rounded-lg bg-muted/60 p-3">
            <p className="mb-2 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
              System Status
            </p>
            <ul className="space-y-1.5 text-xs">
              <li className="flex items-center gap-2 text-sidebar-foreground">
                <span className="size-2 rounded-full bg-success" />
                All Systems Operational
              </li>
              <li className="flex items-center justify-between text-muted-foreground">
                <span className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-success" />
                  Sync Health
                </span>
                <span>99.9%</span>
              </li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
