"use client";

import { useRef, useState } from "react";
import {
  BadgeCheck,
  Bell,
  Building2,
  Camera,
  ChevronRight,
  Clock3,
  Download,
  Globe,
  KeyRound,
  Mail,
  MapPin,
  MonitorSmartphone,
  Moon,
  Monitor,
  Phone,
  ScrollText,
  ShieldCheck,
  Sun,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";

import { ChangePasswordDialog } from "@/components/settings/change-password-dialog";
import { EditProfileDialog } from "@/components/settings/edit-profile-dialog";
import { PreferencesDialog } from "@/components/settings/preferences-dialog";
import {
  RECENT_LOGIN_ACTIVITY,
  RECENT_SYSTEM_ACTIONS,
  ROLE_LABELS,
  ROLE_PERMISSIONS,
  languageLabel,
  timezoneLabel,
  type LoginStatus,
} from "@/components/settings/settings-data";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useMe, useProfile, useUploadAvatar } from "@/hooks/use-profiles";
import { useRegions } from "@/hooks/use-locations";
import { usePageHeader } from "@/hooks/use-page-header";
import { getErrorMessage } from "@/lib/axios";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import { usePreferencesStore } from "@/store/preferencesStore";

function initials(name?: string | null) {
  if (!name) return "AD";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function formatDate(iso?: string | null) {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function SectionHeading({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div className="space-y-0.5">
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
      <p className="text-xs text-muted-foreground">{subtitle}</p>
    </div>
  );
}

/** Tappable settings row with a leading icon, copy, and a trailing control. */
function SettingRow({
  icon: Icon,
  title,
  subtitle,
  onClick,
  trailing,
}: {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  onClick?: () => void;
  trailing?: React.ReactNode;
}) {
  const interactive = !!onClick;
  return (
    <div
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
      className={cn(
        "flex items-center gap-3 rounded-lg border border-transparent px-2.5 py-2.5 transition-colors",
        interactive &&
          "cursor-pointer hover:border-border hover:bg-muted/60 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
      )}
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
      </div>
      {trailing ?? <ChevronRight className="size-4 shrink-0 text-muted-foreground" />}
    </div>
  );
}

function InfoField({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-medium break-words text-foreground">{value}</p>
    </div>
  );
}

const LOGIN_STATUS_STYLES: Record<LoginStatus, string> = {
  current: "bg-primary/10 text-primary",
  success: "bg-success/10 text-success",
  failed: "bg-destructive/10 text-destructive",
};

const LOGIN_STATUS_LABEL: Record<LoginStatus, string> = {
  current: "Current",
  success: "Success",
  failed: "Failed",
};

export default function SettingsPage() {
  usePageHeader(
    "Profile & Settings",
    "Manage your account, security settings and system preferences",
  );

  // --- Live profile (store is the instant source, /me refreshes it) ---
  const storeProfile = useAuthStore((s) => s.profile);
  const setProfile = useAuthStore((s) => s.setProfile);
  const email = useAuthStore((s) => s.user?.email);
  const { data: me } = useMe();
  const profile = me ?? storeProfile;

  const { data: fullProfile } = useProfile(profile?.id ?? "");
  const { data: regions } = useRegions();
  const { mutate: uploadAvatar, isPending: isUploading } = useUploadAvatar();

  // --- Preferences (local, persisted) ---
  const { theme } = useTheme();
  const language = usePreferencesStore((s) => s.language);
  const timezone = usePreferencesStore((s) => s.timezone);
  const notifications = usePreferencesStore((s) => s.notifications);
  const twoFactorEnabled = usePreferencesStore((s) => s.twoFactorEnabled);
  const setTwoFactor = usePreferencesStore((s) => s.setTwoFactor);

  // --- Dialog state ---
  const [editOpen, setEditOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!profile) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="size-7 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  const roleLabel = ROLE_LABELS[profile.role] ?? profile.role;
  const regionName = regions?.find((r) => r.id === profile.region_id)?.name;
  const regionLabel = regionName ? `${regionName}, Ethiopia` : "—";
  const memberSince = formatDate(fullProfile?.created_at);

  const themeLabel =
    theme === "dark" ? "Dark" : theme === "system" ? "System" : "Light";
  const ThemeIcon = theme === "dark" ? Moon : theme === "system" ? Monitor : Sun;
  const enabledChannels = [
    notifications.email && "Email",
    notifications.inApp && "In-App",
    notifications.sms && "SMS",
  ].filter(Boolean);
  const notificationsLabel = enabledChannels.length
    ? enabledChannels.join(", ")
    : "All channels off";

  const onAvatarSelected = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file");
      return;
    }
    uploadAvatar(
      { file },
      {
        onSuccess: ({ avatar_url }) => {
          setProfile({ ...profile, avatar_url });
          toast.success("Profile photo updated");
        },
        onError: (error) => toast.error(getErrorMessage(error)),
      },
    );
  };

  const handleDownloadData = () => {
    const payload = {
      exported_at: new Date().toISOString(),
      account: {
        id: profile.id,
        full_name: profile.full_name,
        email: email ?? null,
        phone: profile.phone,
        role: profile.role,
        region: regionName ?? null,
      },
      preferences: { language, timezone, theme, notifications, twoFactorEnabled },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `vaxilink-account-${profile.id}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success("Your account data has been downloaded");
  };

  const handleTwoFactor = (value: boolean) => {
    setTwoFactor(value);
    toast.success(
      value
        ? "Two-factor authentication enabled"
        : "Two-factor authentication disabled",
    );
  };

  return (
    <div className="space-y-6">
      {/* Page action bar */}
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button variant="outline" size="lg" onClick={handleDownloadData}>
          <Download className="size-4" />
          Download My Data
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* ---------- Main column ---------- */}
        <div className="space-y-6 lg:col-span-2">
          {/* Profile overview */}
          <Card>
            <CardContent className="p-5">
              <p className="mb-4 text-sm font-semibold text-foreground">
                Profile Overview
              </p>
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="relative shrink-0 self-center sm:self-start">
                  <Avatar className="size-24">
                    {profile.avatar_url ? (
                      <AvatarImage
                        src={profile.avatar_url}
                        alt={profile.full_name}
                      />
                    ) : null}
                    <AvatarFallback className="bg-primary/10 text-2xl font-semibold text-primary">
                      {initials(profile.full_name)}
                    </AvatarFallback>
                  </Avatar>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    aria-label="Change profile photo"
                    className="absolute right-0 bottom-0 flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-card transition-colors hover:bg-primary/80 disabled:opacity-60"
                  >
                    {isUploading ? (
                      <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    ) : (
                      <Camera className="size-4" />
                    )}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={onAvatarSelected}
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-semibold text-foreground">
                      {profile.full_name}
                    </h3>
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">
                      <BadgeCheck className="size-3.5" />
                      {roleLabel}
                    </span>
                  </div>

                  <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
                    <span className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Mail className="size-4 shrink-0 text-primary" />
                      <span className="truncate">{email ?? "—"}</span>
                    </span>
                    <span className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Phone className="size-4 shrink-0 text-primary" />
                      {profile.phone ?? "—"}
                    </span>
                    {memberSince ? (
                      <span className="flex items-center gap-2 text-sm text-muted-foreground">
                        <BadgeCheck className="size-4 shrink-0 text-primary" />
                        Member since {memberSince}
                      </span>
                    ) : null}
                    <span className="flex items-center gap-2 text-sm text-muted-foreground">
                      <MapPin className="size-4 shrink-0 text-primary" />
                      {regionLabel}
                    </span>
                  </div>

                  <Button onClick={() => setEditOpen(true)}>Edit Profile</Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Account settings + system preferences */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <Card>
              <CardContent className="space-y-3 p-5">
                <SectionHeading
                  title="Account Settings"
                  subtitle="Manage your account security and authentication."
                />
                <div className="space-y-1">
                  <SettingRow
                    icon={KeyRound}
                    title="Change Password"
                    subtitle="Update your account password"
                    onClick={() => setPasswordOpen(true)}
                  />
                  <SettingRow
                    icon={ShieldCheck}
                    title="Two-Factor Authentication"
                    subtitle={
                      twoFactorEnabled ? "Status: Enabled" : "Status: Disabled"
                    }
                    trailing={
                      <Switch
                        checked={twoFactorEnabled}
                        onCheckedChange={handleTwoFactor}
                        aria-label="Two-factor authentication"
                      />
                    }
                  />
                  <SettingRow
                    icon={MonitorSmartphone}
                    title="Active Sessions"
                    subtitle="1 active session · this device"
                    onClick={() =>
                      toast.info("You are signed in on this device only.")
                    }
                  />
                  <SettingRow
                    icon={ScrollText}
                    title="Security Logs"
                    subtitle="Review recent security events"
                    onClick={() =>
                      toast.info("Detailed security logs are coming soon.")
                    }
                  />
                </div>
                <button
                  onClick={() =>
                    toast.info("Full security settings are coming soon.")
                  }
                  className="flex w-full items-center justify-center gap-1 pt-1 text-sm font-medium text-primary hover:underline"
                >
                  View All Security Settings <ChevronRight className="size-4" />
                </button>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-3 p-5">
                <SectionHeading
                  title="System Preferences"
                  subtitle="Customize your experience and system settings."
                />
                <div className="space-y-1">
                  <SettingRow
                    icon={Globe}
                    title="Language"
                    subtitle={languageLabel(language)}
                    onClick={() => setPreferencesOpen(true)}
                  />
                  <SettingRow
                    icon={Bell}
                    title="Notifications"
                    subtitle={notificationsLabel}
                    onClick={() => setPreferencesOpen(true)}
                  />
                  <SettingRow
                    icon={ThemeIcon}
                    title="Theme"
                    subtitle={themeLabel}
                    onClick={() => setPreferencesOpen(true)}
                  />
                  <SettingRow
                    icon={Clock3}
                    title="Date & Time"
                    subtitle={timezoneLabel(timezone)}
                    onClick={() => setPreferencesOpen(true)}
                  />
                </div>
                <button
                  onClick={() => setPreferencesOpen(true)}
                  className="flex w-full items-center justify-center gap-1 pt-1 text-sm font-medium text-primary hover:underline"
                >
                  View All Preferences <ChevronRight className="size-4" />
                </button>
              </CardContent>
            </Card>
          </div>

          {/* Account information */}
          <Card>
            <CardContent className="space-y-4 p-5">
              <SectionHeading
                title="Account Information"
                subtitle="Your administrator account details."
              />
              <div className="grid gap-4 sm:grid-cols-3">
                <InfoField
                  label="User ID"
                  value={
                    <span className="font-mono text-xs">
                      {profile.id.slice(0, 18)}
                    </span>
                  }
                />
                <InfoField label="Role" value={roleLabel} />
                <InfoField label="Department" value="Health Administration" />
                <InfoField label="Primary Region" value={regionLabel} />
                <InfoField label="Email" value={email ?? "—"} />
                <InfoField label="Phone" value={profile.phone ?? "—"} />
              </div>
              <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                <Button
                  variant="destructive"
                  onClick={() => setDeactivateOpen(true)}
                >
                  <Trash2 className="size-4" />
                  Deactivate Account
                </Button>
                <p className="text-xs text-muted-foreground">
                  Need help?{" "}
                  <button
                    onClick={() =>
                      toast.info("Reach the system administrator at support@vaxilink.gov.et")
                    }
                    className="font-medium text-primary hover:underline"
                  >
                    Contact System Administrator
                  </button>
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ---------- Side column ---------- */}
        <div className="space-y-6 lg:col-span-1">
          {/* Role & permissions */}
          <Card>
            <CardContent className="space-y-4 p-5">
              <SectionHeading
                title="Role & Permissions"
                subtitle="Full access to all modules and administrative functions."
              />
              <ul className="space-y-3">
                {ROLE_PERMISSIONS.map((permission) => {
                  const Icon = permission.icon;
                  return (
                    <li key={permission.label} className="flex items-start gap-3">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-success/10 text-success">
                        <Icon className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground">
                          {permission.label}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {permission.description}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <Button
                variant="outline"
                className="w-full"
                onClick={() =>
                  toast.info("Permission management is coming soon.")
                }
              >
                View All Permissions
              </Button>
            </CardContent>
          </Card>

          {/* Recent login activity */}
          <Card>
            <CardContent className="space-y-3 p-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
                  Recent Login Activity
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                    Sample data
                  </span>
                </h2>
                <button
                  onClick={() => toast.info("Full login history is coming soon.")}
                  className="text-sm font-medium text-primary hover:underline"
                >
                  View All
                </button>
              </div>
              <ul className="space-y-1">
                {RECENT_LOGIN_ACTIVITY.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-center gap-3 rounded-lg py-2"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                      <MonitorSmartphone className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {entry.device}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {entry.time} · IP {entry.ip}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium",
                        LOGIN_STATUS_STYLES[entry.status],
                      )}
                    >
                      {LOGIN_STATUS_LABEL[entry.status]}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {/* Recent system actions */}
          <Card>
            <CardContent className="space-y-3 p-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
                  Recent System Actions
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                    Sample data
                  </span>
                </h2>
                <button
                  onClick={() => toast.info("Full activity log is coming soon.")}
                  className="text-sm font-medium text-primary hover:underline"
                >
                  View All
                </button>
              </div>
              <ul className="space-y-1">
                {RECENT_SYSTEM_ACTIONS.map((action) => (
                  <li
                    key={action.id}
                    className="flex items-start gap-3 rounded-lg py-2"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <Building2 className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground">
                        {action.title}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {action.detail} · {action.time}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ---------- Dialogs ---------- */}
      <EditProfileDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        profile={profile}
      />
      <ChangePasswordDialog open={passwordOpen} onOpenChange={setPasswordOpen} />
      <PreferencesDialog
        open={preferencesOpen}
        onOpenChange={setPreferencesOpen}
      />

      <Dialog open={deactivateOpen} onOpenChange={setDeactivateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deactivate account?</DialogTitle>
            <DialogDescription>
              For security, an administrator account cannot deactivate itself.
              Submitting this request notifies another administrator to review
              it.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter showCloseButton>
            <Button
              variant="destructive"
              onClick={() => {
                setDeactivateOpen(false);
                toast.success(
                  "Deactivation request submitted for administrator review.",
                );
              }}
            >
              Submit request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
