import { TONE_COLOR, type Tone } from "./dashboard-data";

/** Compact inline trend line for table rows (no chart library overhead). */
export function Sparkline({
  points,
  tone = "success",
  width = 72,
  height = 26,
}: {
  points: number[];
  tone?: Tone;
  width?: number;
  height?: number;
}) {
  if (points.length < 2) return null;

  const pad = 3;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const step = (width - pad * 2) / (points.length - 1);

  const d = points
    .map((p, i) => {
      const x = pad + i * step;
      const y = height - pad - ((p - min) / range) * (height - pad * 2);
      return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg width={width} height={height} className="overflow-visible" aria-hidden>
      <path
        d={d}
        fill="none"
        stroke={TONE_COLOR[tone]}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
