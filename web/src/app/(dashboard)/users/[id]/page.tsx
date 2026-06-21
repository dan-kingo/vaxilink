"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Ban, MapPin, Plus, Trash2, Users } from "lucide-react";
import { toast } from "sonner";

import { AreaSelect, type AreaValue } from "@/components/users/area-select";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  useCreateHewCaregiverAssignment,
  useCreateHewKebeleAssignment,
  useEndHewKebeleAssignment,
  useHewCaregiverAssignments,
  useHewKebeleAssignments,
  useRemoveHewCaregiverAssignment,
} from "@/hooks/use-hews";
import { useAdminUpdateProfile, useDeactivateProfile, useProfile } from "@/hooks/use-profiles";
import { usePageHeader } from "@/hooks/use-page-header";
import { useConfirm } from "@/providers/confirm-provider";
import { getErrorMessage } from "@/lib/axios";
import { cn } from "@/lib/utils";
import type { Role } from "@/types/api";

const EMPTY_AREA: AreaValue = { regionId: "", zoneId: "", woredaId: "", kebeleId: "" };

export default function UserDetailPage() {
  usePageHeader("Manage User", "Edit account details and assignments");
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();

  const { data: profile, isLoading } = useProfile(id);
  const updateProfile = useAdminUpdateProfile();
  const deactivate = useDeactivateProfile();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<Role>("caregiver");
  const [isActive, setIsActive] = useState(true);

  // Hydrate the form once the profile loads.
  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name);
      setPhone(profile.phone ?? "");
      setRole(profile.role);
      setIsActive(profile.is_active);
    }
  }, [profile]);

  const handleSave = () => {
    updateProfile.mutate(
      {
        id,
        payload: {
          full_name: fullName.trim(),
          phone: phone.trim() ? phone.trim() : null,
          role,
          is_active: isActive,
        },
      },
      {
        onSuccess: () => toast.success("User updated"),
        onError: (e) => toast.error(getErrorMessage(e)),
      },
    );
  };

  const confirm = useConfirm();

  const handleDeactivate = async () => {
    const ok = await confirm({
      title: "Deactivate user",
      description: "This user will no longer be able to sign in.",
      confirmText: "Deactivate",
      variant: "destructive",
    });
    if (!ok) return;
    deactivate.mutate(id, {
      onSuccess: () => {
        toast.success("User deactivated");
        setIsActive(false);
      },
      onError: (e) => toast.error(getErrorMessage(e)),
    });
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit">
          <Link href="/users">
            <ArrowLeft className="size-4" />
            Back to users
          </Link>
        </Button>
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">User not found.</CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit">
        <Link href="/users">
          <ArrowLeft className="size-4" />
          Back to users
        </Link>
      </Button>

      {/* Account details */}
      <Card>
        <CardContent className="space-y-5 p-6">
          <h2 className="text-lg font-semibold">Account details</h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Full name</label>
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Phone</label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Role</label>
              <Select value={role} onValueChange={(v) => setRole(v as Role)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="hew">HEW</SelectItem>
                  <SelectItem value="caregiver">Caregiver</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <p className="text-sm font-medium">Active</p>
                <p className="text-xs text-muted-foreground">Can sign in when enabled</p>
              </div>
              <Switch checked={isActive} onCheckedChange={setIsActive} />
            </div>
          </div>

          <div className="flex justify-between">
            {profile.is_active ? (
              <Button
                variant="ghost"
                className="text-destructive hover:text-destructive"
                onClick={handleDeactivate}
                disabled={deactivate.isPending}
              >
                <Ban className="size-4" />
                Deactivate account
              </Button>
            ) : (
              <span />
            )}
            <Button onClick={handleSave} disabled={updateProfile.isPending}>
              {updateProfile.isPending ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* HEW assignments */}
      {profile.role === "hew" && <HewAssignments hewProfileId={profile.id} />}
    </div>
  );
}

// --- HEW assignment management -------------------------------------------------

function HewAssignments({ hewProfileId }: { hewProfileId: string }) {
  const kebeleAssignments = useHewKebeleAssignments(hewProfileId);
  const caregiverAssignments = useHewCaregiverAssignments(hewProfileId);
  const createKebele = useCreateHewKebeleAssignment(hewProfileId);
  const endKebele = useEndHewKebeleAssignment(hewProfileId);
  const addCaregiver = useCreateHewCaregiverAssignment(hewProfileId);
  const removeCaregiver = useRemoveHewCaregiverAssignment(hewProfileId);
  const confirm = useConfirm();

  const [area, setArea] = useState<AreaValue>(EMPTY_AREA);
  const [isPrimary, setIsPrimary] = useState(false);
  const [caregiverId, setCaregiverId] = useState("");

  const handleAddKebele = () => {
    if (!area.kebeleId) {
      toast.error("Select a kebele first.");
      return;
    }
    createKebele.mutate(
      { kebele_id: area.kebeleId, is_primary: isPrimary },
      {
        onSuccess: (res) => {
          toast.success(
            `Kebele assigned · ${res.linked_caregivers} caregiver(s) linked`,
          );
          setArea(EMPTY_AREA);
          setIsPrimary(false);
        },
        onError: (e) => toast.error(getErrorMessage(e)),
      },
    );
  };

  const handleAddCaregiver = () => {
    if (!caregiverId.trim()) return;
    addCaregiver.mutate(
      { caregiver_profile_id: caregiverId.trim() },
      {
        onSuccess: () => {
          toast.success("Caregiver assigned");
          setCaregiverId("");
        },
        onError: (e) => toast.error(getErrorMessage(e)),
      },
    );
  };

  const kAssignments = kebeleAssignments.data ?? [];
  const cAssignments = caregiverAssignments.data ?? [];

  return (
    <>
      {/* Kebele assignments */}
      <Card>
        <CardContent className="space-y-4 p-6">
          <div className="flex items-center gap-2">
            <MapPin className="size-5 text-primary" />
            <h2 className="text-lg font-semibold">Kebele assignments</h2>
          </div>

          <div className="space-y-2">
            {kebeleAssignments.isLoading ? (
              <Skeleton className="h-16 w-full" />
            ) : kAssignments.length === 0 ? (
              <p className="text-sm text-muted-foreground">No kebele assignments yet.</p>
            ) : (
              kAssignments.map((a) => {
                const ended = !!a.ends_on;
                return (
                  <div
                    key={a.id}
                    className="flex items-center justify-between rounded-lg border p-3 text-sm"
                  >
                    <div>
                      <p className="font-medium">
                        Kebele {a.kebele_id.slice(0, 8)}…
                        {a.is_primary && (
                          <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                            Primary
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        From {a.starts_on}
                        {a.ends_on ? ` · ended ${a.ends_on}` : " · active"}
                      </p>
                    </div>
                    {!ended && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        disabled={endKebele.isPending}
                        onClick={async () => {
                          const ok = await confirm({
                            title: "End kebele assignment",
                            description:
                              "This HEW will no longer be assigned to this kebele.",
                            confirmText: "End assignment",
                            variant: "destructive",
                          });
                          if (!ok) return;
                          endKebele.mutate(a.id, {
                            onSuccess: () => toast.success("Assignment ended"),
                            onError: (e) => toast.error(getErrorMessage(e)),
                          });
                        }}
                      >
                        <Trash2 className="size-4" />
                        End
                      </Button>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Add kebele */}
          <div className="space-y-3 rounded-lg border border-dashed p-4">
            <p className="text-sm font-medium">Assign a new kebele</p>
            <AreaSelect value={area} onChange={setArea} />
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={isPrimary} onCheckedChange={setIsPrimary} />
                Set as primary
              </label>
              <Button size="sm" onClick={handleAddKebele} disabled={createKebele.isPending || !area.kebeleId}>
                <Plus className="size-4" />
                Assign kebele
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Caregiver assignments */}
      <Card>
        <CardContent className="space-y-4 p-6">
          <div className="flex items-center gap-2">
            <Users className="size-5 text-primary" />
            <h2 className="text-lg font-semibold">Caregiver assignments</h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Caregivers in an assigned kebele are linked automatically. You can also remove
            links or add a specific caregiver by profile ID.
          </p>

          <div className="space-y-2">
            {caregiverAssignments.isLoading ? (
              <Skeleton className="h-16 w-full" />
            ) : cAssignments.length === 0 ? (
              <p className="text-sm text-muted-foreground">No caregiver assignments yet.</p>
            ) : (
              cAssignments.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between rounded-lg border p-3 text-sm"
                >
                  <div>
                    <p className="font-medium">Caregiver {a.caregiver_profile_id.slice(0, 8)}…</p>
                    <p className="text-xs text-muted-foreground">
                      <span
                        className={cn(
                          a.status === "active" ? "text-success" : "text-muted-foreground",
                        )}
                      >
                        {a.status}
                      </span>
                    </p>
                  </div>
                  {a.status === "active" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      disabled={removeCaregiver.isPending}
                      onClick={async () => {
                        const ok = await confirm({
                          title: "Remove caregiver",
                          description:
                            "This caregiver will be unlinked from the HEW.",
                          confirmText: "Remove",
                          variant: "destructive",
                        });
                        if (!ok) return;
                        removeCaregiver.mutate(a.id, {
                          onSuccess: () => toast.success("Caregiver unlinked"),
                          onError: (e) => toast.error(getErrorMessage(e)),
                        });
                      }}
                    >
                      <Trash2 className="size-4" />
                      Remove
                    </Button>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="flex items-end gap-2 rounded-lg border border-dashed p-4">
            <div className="flex-1 space-y-1.5">
              <label className="text-sm font-medium">Caregiver profile ID</label>
              <Input
                value={caregiverId}
                onChange={(e) => setCaregiverId(e.target.value)}
                placeholder="UUID of the caregiver"
              />
            </div>
            <Button size="sm" onClick={handleAddCaregiver} disabled={addCaregiver.isPending || !caregiverId.trim()}>
              <Plus className="size-4" />
              Add
            </Button>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
