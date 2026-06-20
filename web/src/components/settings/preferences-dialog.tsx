"use client";

import { useTheme } from "next-themes";
import { Bell, Globe, Clock3, Monitor, Moon, Sun } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  LANGUAGE_OPTIONS,
  TIMEZONE_OPTIONS,
} from "@/components/settings/settings-data";
import {
  usePreferencesStore,
  type LanguageCode,
  type NotificationChannels,
} from "@/store/preferencesStore";

type PreferencesDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const NOTIFICATION_ROWS: {
  key: keyof NotificationChannels;
  label: string;
  description: string;
}[] = [
  { key: "email", label: "Email", description: "Account and report summaries" },
  { key: "inApp", label: "In-App", description: "Alerts inside the portal" },
  { key: "sms", label: "SMS", description: "Critical security notices only" },
];

function FieldLabel({
  icon: Icon,
  title,
  hint,
}: {
  icon: typeof Globe;
  title: string;
  hint: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="size-4 text-muted-foreground" />
      <div>
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
    </div>
  );
}

export function PreferencesDialog({
  open,
  onOpenChange,
}: PreferencesDialogProps) {
  const { theme, setTheme } = useTheme();
  const language = usePreferencesStore((s) => s.language);
  const timezone = usePreferencesStore((s) => s.timezone);
  const notifications = usePreferencesStore((s) => s.notifications);
  const setLanguage = usePreferencesStore((s) => s.setLanguage);
  const setTimezone = usePreferencesStore((s) => s.setTimezone);
  const setNotification = usePreferencesStore((s) => s.setNotification);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>System Preferences</DialogTitle>
          <DialogDescription>
            Customize your experience. Changes are saved automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {/* Language */}
          <div className="flex items-center justify-between gap-4">
            <FieldLabel
              icon={Globe}
              title="Language"
              hint="Choose your preferred language"
            />
            <Select
              value={language}
              onValueChange={(v) => setLanguage(v as LanguageCode)}
            >
              <SelectTrigger size="sm" className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGE_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Theme */}
          <div className="flex items-center justify-between gap-4">
            <FieldLabel
              icon={theme === "dark" ? Moon : theme === "system" ? Monitor : Sun}
              title="Theme"
              hint="Select your preferred theme"
            />
            <Select value={theme ?? "light"} onValueChange={setTheme}>
              <SelectTrigger size="sm" className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="light">Light</SelectItem>
                <SelectItem value="dark">Dark</SelectItem>
                <SelectItem value="system">System</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Date & time */}
          <div className="flex items-center justify-between gap-4">
            <FieldLabel
              icon={Clock3}
              title="Date & Time"
              hint="Configure your timezone"
            />
            <Select value={timezone} onValueChange={setTimezone}>
              <SelectTrigger size="sm" className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIMEZONE_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Notifications */}
          <div className="space-y-3 rounded-lg border border-border p-3">
            <FieldLabel
              icon={Bell}
              title="Notifications"
              hint="Manage your notification channels"
            />
            <div className="space-y-2.5">
              {NOTIFICATION_ROWS.map((row) => (
                <div
                  key={row.key}
                  className="flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-sm text-foreground">{row.label}</p>
                    <p className="text-xs text-muted-foreground">
                      {row.description}
                    </p>
                  </div>
                  <Switch
                    checked={notifications[row.key]}
                    onCheckedChange={(v) => setNotification(row.key, v)}
                    aria-label={`${row.label} notifications`}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter showCloseButton />
      </DialogContent>
    </Dialog>
  );
}
