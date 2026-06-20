/**
 * Decorative "home visit tour" animation for the login branding panel.
 *
 * A winding route is drawn across a map grid; flowing dashes convey direction
 * of travel, and a health-worker marker moves along the path (SMIL animateMotion)
 * visiting each home node. Purely presentational — no data, no interaction.
 */

const ROUTE_D =
  "M 36 344 C 70 300 96 296 132 286 C 178 272 196 232 168 198 C 150 176 196 150 236 158 C 286 168 300 120 346 104";

// Stops along the route: the clinic (origin) and the homes being visited.
const STOPS: { x: number; y: number; clinic?: boolean; delay: number }[] = [
  { x: 36, y: 344, clinic: true, delay: 0 },
  { x: 132, y: 286, delay: 0.6 },
  { x: 168, y: 198, delay: 1.2 },
  { x: 236, y: 158, delay: 1.8 },
  { x: 346, y: 104, delay: 2.4 },
];

function HomeMark({ x, y, delay }: { x: number; y: number; delay: number }) {
  return (
    <g transform={`translate(${x - 9} ${y - 9})`}>
      {/* Pulsing halo as the worker arrives */}
      <circle
        cx="9"
        cy="9"
        r="9"
        className="origin-center fill-white/30 [animation-delay:var(--d)] motion-safe:animate-ping"
        style={{ ["--d" as string]: `${delay + 3}s` }}
      />
      <circle cx="9" cy="9" r="11" className="fill-white/95" />
      {/* House glyph */}
      <path
        d="M9 4.5 L14 8.5 V14 H4 V8.5 Z"
        className="fill-none stroke-primary"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <rect x="7.5" y="10" width="3" height="4" className="fill-primary" />
    </g>
  );
}

export function VaccinationRouteMap({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 384 384"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      className={className}
    >
      {/* Road bed — faint full route */}
      <path
        d={ROUTE_D}
        className="fill-none stroke-white/20"
        strokeWidth="6"
        strokeLinecap="round"
      />
      {/* Drawn route */}
      <path
        d={ROUTE_D}
        className="vx-route-draw fill-none stroke-white/70"
        strokeWidth="2.5"
        strokeLinecap="round"
        style={{ strokeDasharray: 1000, ["--route-len" as string]: "1000" }}
      />
      {/* Flowing dotted overlay → direction of travel */}
      <path
        d={ROUTE_D}
        className="vx-route-flow fill-none stroke-white"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray="1 12"
      />

      {/* Home / clinic stops */}
      {STOPS.map((s) =>
        s.clinic ? (
          <g key="clinic" transform={`translate(${s.x - 10} ${s.y - 10})`}>
            <circle cx="10" cy="10" r="12" className="fill-success" />
            <path
              d="M10 5 V15 M5 10 H15"
              className="stroke-white"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </g>
        ) : (
          <HomeMark key={`${s.x}-${s.y}`} x={s.x} y={s.y} delay={s.delay} />
        ),
      )}

      {/* Health-worker marker travelling the route */}
      <g>
        <circle r="7" className="fill-white">
          <animateMotion dur="8s" repeatCount="indefinite" rotate="auto" path={ROUTE_D} />
        </circle>
        <circle r="13" className="fill-white/30">
          <animateMotion dur="8s" repeatCount="indefinite" path={ROUTE_D} />
        </circle>
        <circle r="3" className="fill-primary">
          <animateMotion dur="8s" repeatCount="indefinite" path={ROUTE_D} />
        </circle>
      </g>
    </svg>
  );
}
