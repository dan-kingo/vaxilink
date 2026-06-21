"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useKebeles, useRegions, useWoredas, useZones } from "@/hooks/use-locations";

export type AreaValue = {
  regionId: string;
  zoneId: string;
  woredaId: string;
  kebeleId: string;
};

/**
 * Cascading Region → Zone → Woreda → Kebele picker. Selecting a higher level
 * resets the levels below it. Used when provisioning a user and when assigning a
 * HEW to a kebele.
 */
export function AreaSelect({
  value,
  onChange,
}: {
  value: AreaValue;
  onChange: (next: AreaValue) => void;
}) {
  const regions = useRegions();
  const zones = useZones({ regionId: value.regionId });
  const woredas = useWoredas({ zoneId: value.zoneId });
  const kebeles = useKebeles({ woredaId: value.woredaId });

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1.5">
        <label className="text-sm font-medium">Region</label>
        <Select
          value={value.regionId || undefined}
          onValueChange={(regionId) =>
            onChange({ regionId, zoneId: "", woredaId: "", kebeleId: "" })
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="Select region" />
          </SelectTrigger>
          <SelectContent>
            {(regions.data ?? []).map((r) => (
              <SelectItem key={r.id} value={r.id}>
                {r.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">Zone</label>
        <Select
          value={value.zoneId || undefined}
          disabled={!value.regionId}
          onValueChange={(zoneId) =>
            onChange({ ...value, zoneId, woredaId: "", kebeleId: "" })
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="Select zone" />
          </SelectTrigger>
          <SelectContent>
            {(zones.data ?? []).map((z) => (
              <SelectItem key={z.id} value={z.id}>
                {z.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">Woreda</label>
        <Select
          value={value.woredaId || undefined}
          disabled={!value.zoneId}
          onValueChange={(woredaId) => onChange({ ...value, woredaId, kebeleId: "" })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select woreda" />
          </SelectTrigger>
          <SelectContent>
            {(woredas.data?.data ?? []).map((w) => (
              <SelectItem key={w.id} value={w.id}>
                {w.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">Kebele</label>
        <Select
          value={value.kebeleId || undefined}
          disabled={!value.woredaId}
          onValueChange={(kebeleId) => onChange({ ...value, kebeleId })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select kebele" />
          </SelectTrigger>
          <SelectContent>
            {(kebeles.data?.data ?? []).map((k) => (
              <SelectItem key={k.id} value={k.id}>
                {k.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
