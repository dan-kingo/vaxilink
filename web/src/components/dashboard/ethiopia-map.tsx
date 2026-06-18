"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { geoMercator, geoPath } from "d3-geo";
import type { Feature, FeatureCollection, Geometry } from "geojson";

import { cn } from "@/lib/utils";
import { coverageColor, normalizeRegion } from "./dashboard-data";

const VIEW_W = 560;
const VIEW_H = 440;

type RegionFeature = Feature<Geometry, { name: string; id: string }>;

type HoverState = {
  name: string;
  value: number | null;
  x: number;
  y: number;
};

type FetchState = "loading" | "success" | "error";

/**
 * Ethiopia regional choropleth. Reads `public/ethiopia-regions.geojson` and
 * fills each region by its coverage percentage. `coverage` is keyed by region
 * name (any casing/spacing — matched loosely against the GeoJSON `name`).
 */
export function EthiopiaMap({
  coverage,
  className,
}: {
  coverage: Record<string, number>;
  className?: string;
}) {
  const [geo, setGeo] = useState<FeatureCollection | null>(null);
  const [fetchState, setFetchState] = useState<FetchState>("loading");
  const [hover, setHover] = useState<HoverState | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    fetch("/ethiopia-regions.geojson")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data: FeatureCollection) => {
        if (active) {
          setGeo(data);
          setFetchState("success");
        }
      })
      .catch(() => {
        if (active) setFetchState("error");
      });
    return () => {
      active = false;
    };
  }, []);

  // Look coverage up by a normalised region name so "SNNPR" / "Benishangul-Gumuz"
  // match regardless of how the API spells them.
  const normalizedCoverage = useMemo(() => {
    const out: Record<string, number> = {};
    for (const [key, value] of Object.entries(coverage)) {
      out[normalizeRegion(key)] = value;
    }
    return out;
  }, [coverage]);

  const shapes = useMemo(() => {
    if (!geo) return [];
    const projection = geoMercator().fitSize([VIEW_W, VIEW_H], geo);
    const path = geoPath(projection);
    return (geo.features as RegionFeature[]).map((feature) => {
      const name = feature.properties.name;
      const value = normalizedCoverage[normalizeRegion(name)] ?? null;
      return {
        name,
        value,
        d: path(feature) ?? "",
        fill: value === null ? "#e2e8f0" : coverageColor(value),
      };
    });
  }, [geo, normalizedCoverage]);

  function handleMove(e: React.MouseEvent, name: string, value: number | null) {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return;
    setHover({ name, value, x: e.clientX - rect.left, y: e.clientY - rect.top });
  }

  return (
    <div ref={wrapRef} className={cn("relative w-full", className)}>
      {fetchState === "loading" || shapes.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
          {fetchState === "error"
            ? "Map unavailable."
            : "Loading map…"}
        </div>
      ) : (
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="h-auto w-full"
          role="img"
          aria-label="Regional vaccination coverage map of Ethiopia"
        >
          {shapes.map((shape) => (
            <path
              key={shape.name}
              d={shape.d}
              fill={shape.fill}
              stroke="#ffffff"
              strokeWidth={1}
              className="cursor-pointer transition-opacity hover:opacity-80"
              onMouseEnter={(e) => handleMove(e, shape.name, shape.value)}
              onMouseMove={(e) => handleMove(e, shape.name, shape.value)}
              onMouseLeave={() => setHover(null)}
            />
          ))}
        </svg>
      )}

      {hover ? (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-border bg-popover px-2.5 py-1.5 text-xs shadow-md"
          style={{ left: hover.x, top: hover.y - 8 }}
        >
          <p className="font-medium text-foreground">{hover.name}</p>
          <p className="text-muted-foreground">
            {hover.value === null ? "No data" : `${hover.value}% coverage`}
          </p>
        </div>
      ) : null}
    </div>
  );
}
