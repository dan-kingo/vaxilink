"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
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
import { useAdminCreateUser } from "@/hooks/use-auth";
import { usePageHeader } from "@/hooks/use-page-header";
import { getErrorMessage } from "@/lib/axios";
import type { Role } from "@/types/api";

const EMPTY_AREA: AreaValue = { regionId: "", zoneId: "", woredaId: "", kebeleId: "" };

export default function NewUserPage() {
  usePageHeader("Add User", "Provision a new admin, HEW, or caregiver account");
  const router = useRouter();
  const createUser = useAdminCreateUser();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<Role>("hew");
  const [employeeCode, setEmployeeCode] = useState("");
  const [supervisorName, setSupervisorName] = useState("");
  const [area, setArea] = useState<AreaValue>(EMPTY_AREA);

  const areaComplete =
    area.regionId && area.zoneId && area.woredaId && area.kebeleId;
  const canSubmit =
    fullName.trim().length >= 2 &&
    /\S+@\S+\.\S+/.test(email) &&
    password.length >= 8 &&
    areaComplete &&
    (role !== "hew" || employeeCode.trim().length > 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) {
      toast.error("Please complete all required fields.");
      return;
    }

    createUser.mutate(
      {
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        role,
        ...(phone.trim() ? { phone: phone.trim() } : {}),
        regionId: area.regionId,
        zoneId: area.zoneId,
        woredaId: area.woredaId,
        kebeleId: area.kebeleId,
        ...(role === "hew"
          ? {
              employeeCode: employeeCode.trim(),
              ...(supervisorName.trim() ? { supervisorName: supervisorName.trim() } : {}),
            }
          : {}),
      },
      {
        onSuccess: () => {
          toast.success("User created");
          router.push("/users");
        },
        onError: (err) => toast.error(getErrorMessage(err)),
      },
    );
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit">
        <Link href="/users">
          <ArrowLeft className="size-4" />
          Back to users
        </Link>
      </Button>

      <Card>
        <CardContent className="p-6">
          <form className="space-y-5" onSubmit={handleSubmit}>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Full name</label>
                <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Jane Doe" />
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
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Email</label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="jane@example.com" />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Phone (optional)</label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+251…" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium">Temporary password</label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
              />
            </div>

            {role === "hew" && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Employee code</label>
                  <Input value={employeeCode} onChange={(e) => setEmployeeCode(e.target.value)} placeholder="HEW-0001" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Supervisor name (optional)</label>
                  <Input value={supervisorName} onChange={(e) => setSupervisorName(e.target.value)} />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-sm font-medium">Assigned area</p>
              <AreaSelect value={area} onChange={setArea} />
              <p className="text-xs text-muted-foreground">
                For HEWs, this kebele becomes their primary assignment and links them to caregivers already there.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button asChild variant="outline" type="button">
                <Link href="/users">Cancel</Link>
              </Button>
              <Button type="submit" disabled={!canSubmit || createUser.isPending}>
                {createUser.isPending ? "Creating…" : "Create user"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
