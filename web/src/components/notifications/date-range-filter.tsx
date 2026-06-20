"use client";

import { useState } from "react";
import { CalendarDays, ChevronDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type DateRangePreset =
  | "all"
  | "today"
  | "7d"
  | "30d"
  | "month"
  | "custom";

export type DateRange = {
  preset: DateRangePreset;
  /** ISO timestamps (inclusive) — undefined means unbounded. */
  start?: string;
  end?: string;
  /** Human label shown on the trigger. */
  label: string;
};

function startOfDay(d: Date) {
  const copy = new Date(d);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function endOfDay(d: Date) {
  const copy = new Date(d);
  copy.setHours(23, 59, 59, 999);
  return copy;
}

function rangeLabel(start: Date, end: Date) {
  const sameYear = start.getFullYear() === end.getFullYear();
  const startStr = start.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
  const endStr = end.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return `${startStr} – ${endStr}`;
}

/** Builds a concrete {@link DateRange} for a given preset, relative to today. */
export function buildPresetRange(preset: Exclude<DateRangePreset, "custom">): DateRange {
  const now = new Date();
  const end = endOfDay(now);

  switch (preset) {
    case "today": {
      const start = startOfDay(now);
      return { preset, start: start.toISOString(), end: end.toISOString(), label: "Today" };
    }
    case "7d": {
      const start = startOfDay(new Date(now.getTime() - 6 * 86_400_000));
      return { preset, start: start.toISOString(), end: end.toISOString(), label: "Last 7 days" };
    }
    case "30d": {
      const start = startOfDay(new Date(now.getTime() - 29 * 86_400_000));
      return { preset, start: start.toISOString(), end: end.toISOString(), label: "Last 30 days" };
    }
    case "month": {
      const start = startOfDay(new Date(now.getFullYear(), now.getMonth(), 1));
      return {
        preset,
        start: start.toISOString(),
        end: end.toISOString(),
        label: rangeLabel(start, now),
      };
    }
    case "all":
    default:
      return { preset: "all", label: "All time" };
  }
}

const PRESETS: { value: Exclude<DateRangePreset, "custom">; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "month", label: "This month" },
  { value: "all", label: "All time" },
];

type DateRangeFilterProps = {
  value: DateRange;
  onChange: (range: DateRange) => void;
};

export function DateRangeFilter({ value, onChange }: DateRangeFilterProps) {
  const [open, setOpen] = useState(false);
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  const applyCustom = () => {
    if (!customStart || !customEnd) return;
    const start = startOfDay(new Date(customStart));
    const end = endOfDay(new Date(customEnd));
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return;
    onChange({
      preset: "custom",
      start: start.toISOString(),
      end: end.toISOString(),
      label: rangeLabel(start, end),
    });
    setOpen(false);
  };

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="lg" className="gap-2">
          <CalendarDays className="size-4 text-muted-foreground" />
          {value.label}
          <ChevronDown className="size-4 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        {PRESETS.map((preset) => (
          <DropdownMenuItem
            key={preset.value}
            onSelect={() => onChange(buildPresetRange(preset.value))}
            className={cn(
              value.preset === preset.value && "bg-muted text-foreground",
            )}
          >
            {preset.label}
          </DropdownMenuItem>
        ))}

        <DropdownMenuSeparator />

        {/* Custom range — onSelect is prevented so the menu stays open while typing */}
        <div
          className="space-y-2 px-2 py-1.5"
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <p className="text-xs font-medium text-muted-foreground">
            Custom range
          </p>
          <div className="flex flex-col gap-2">
            <Input
              type="date"
              value={customStart}
              max={customEnd || undefined}
              onChange={(e) => setCustomStart(e.target.value)}
              aria-label="Start date"
            />
            <Input
              type="date"
              value={customEnd}
              min={customStart || undefined}
              onChange={(e) => setCustomEnd(e.target.value)}
              aria-label="End date"
            />
            <Button
              size="sm"
              className="w-full"
              disabled={!customStart || !customEnd}
              onClick={applyCustom}
            >
              Apply range
            </Button>
          </div>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
