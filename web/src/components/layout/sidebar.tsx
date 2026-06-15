"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "./nav-config";

type SidebarNavProps = {
  /** Called after a nav link is clicked — used to close the mobile drawer. */
  onNavigate?: () => void;
  className?: string;
};

/**
 * Reusable dashboard sidebar. Rendered as a fixed rail on desktop and inside a
 * slide-over Sheet on mobile, so the markup lives here once and is shared.
 */
export function SidebarNav({ onNavigate, className }: SidebarNavProps) {
  const pathname = usePathname();

  return (
    <div
      className={cn(
        "flex h-full w-64 flex-col border-r border-sidebar-border bg-sidebar",
        className,
      )}
    >
      {/* Brand */}
      <div className="flex h-16 items-center border-b border-sidebar-border px-5">
        <Logo href="/dashboard" showSubtitle size={26} />
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
              )}
            >
              <Icon
                className={cn(
                  "size-5 shrink-0",
                  active
                    ? "text-sidebar-primary"
                    : "text-muted-foreground group-hover:text-sidebar-primary",
                )}
              />
              <span className="flex-1 truncate">{item.label}</span>
              {item.badge ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[11px] font-semibold text-white">
                  {item.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      {/* System status */}
      <div className="border-t border-sidebar-border p-4">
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
      </div>
    </div>
  );
}
