/**
 * The world map: floating islands with game-style landmarks.
 * Lighting follows the visitor's local time (see src/timeOfDay.ts and .tod-* in styles.css).
 */
import { memo, useMemo } from "react";
import { AnimatePresence, motion, useTransform, type MotionValue } from "framer-motion";
import { PLACES, REGIONS, VOYAGE, WORLD, placeById, type Place, type Region, type RegionId } from "../data/world";
import { arc, blobPoints, smoothPath, type Pt } from "./geometry";
import { Glyph } from "./Glyphs";

type Props = {
  visited: Set<string>;
  current: string;
  target: string | null;
  discovered: Set<RegionId>;
  avatarX: MotionValue<number>;
  avatarY: MotionValue<number>;
  onSelect: (id: string) => void;
  index: Record<string, number>;
};

function rng(seed: number) {
  let s = seed * 7919 + 104729;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function inside([x, y]: Pt, poly: Pt[]) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/* ---------------- screen-fixed backdrop with parallax ---------------- */

function ridge(seed: number, peaks: number, h: number, jag: number) {
  const r = rng(seed);
  const pts: string[] = ["M0,400"];
  const n = peaks * 6;
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * 2000;
    const base = Math.sin((i / n) * Math.PI * peaks + r() * 0.6) * 0.5 + 0.5;
    const y = 400 - (h * 0.45 + base * h * 0.55 + (r() - 0.5) * jag);
    pts.push(`L${x.toFixed(0)},${y.toFixed(0)}`);
  }
  return pts.join(" ") + " L2000,400 Z";
}

export function RealmBackdrop({ camX, camY }: { camX: MotionValue<number>; camY: MotionValue<number> }) {
  const farX = useTransform(camX, (v) => v * 0.06);
  const nearX = useTransform(camX, (v) => v * 0.14);
  const farY = useTransform(camY, (v) => v * 0.03);
  const nearY = useTransform(camY, (v) => v * 0.07);
  const far = useMemo(() => ridge(4, 5, 260, 60), []);
  const near = useMemo(() => ridge(9, 3, 220, 90), []);
  return (
    <div className="realm-backdrop" aria-hidden>
      {/* one sky per time of day; the active one fades in (see .tod-* in styles.css) */}
      <div className="realm-sky sky-day" />
      <div className="realm-sky sky-dusk" />
      <div className="realm-sky sky-night" />
      <div className="realm-stars" />
      <div className="realm-stars more" />
      <div className="realm-sun" />
      <div className="realm-moon" />
      <motion.svg className="realm-ridge far" viewBox="0 0 2000 400" preserveAspectRatio="none" style={{ x: farX, y: farY }}>
        <path d={far} />
      </motion.svg>
      <motion.svg className="realm-ridge near" viewBox="0 0 2000 400" preserveAspectRatio="none" style={{ x: nearX, y: nearY }}>
        <path d={near} />
      </motion.svg>
      <div className="realm-haze" />
      <div className="birds">
        {[0, 1, 2].map((i) => (
          <svg key={i} viewBox="0 0 20 8" style={{ animationDelay: `${i * -6}s`, top: `${14 + i * 6}%` }}>
            <path d="M0 4 Q5 0 10 4 Q15 0 20 4" />
          </svg>
        ))}
      </div>
    </div>
  );
}

/* ---------------- islands ---------------- */

type IslandGeo = { top: string; cliff: string; under: string; falls: Pt[]; trees: Pt[]; poly: Pt[] };

function islandGeo(r: Region): IslandGeo {
  const pts = blobPoints(r.cx, r.cy, r.rx, r.ry, r.seed, 1, 72);
  const n = pts.length;
  // bottom half of the outline (t in [0, π] is the lower edge), right → left
  const bottom = pts.slice(0, n / 2 + 1);
  const rand = rng(r.seed + 100);
  const right = bottom[0], left = bottom[bottom.length - 1];
  const depth = r.ry * 1.25;
  const jag: Pt[] = [];
  const m = 18;
  for (let j = 1; j < m; j++) {
    const u = j / m;
    const x = left[0] + (right[0] - left[0]) * u + (rand() - 0.5) * 30;
    const d = depth * Math.pow(Math.sin(Math.PI * u), 0.9) * (0.7 + rand() * 0.45);
    jag.push([x, r.cy + r.ry * 0.35 + d]);
  }
  const under =
    `M${right[0]},${right[1]} ` +
    bottom.map((p) => `L${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ") +
    " " +
    jag.map((p) => `L${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ") +
    " Z";

  const cliffPts: Pt[] = pts.map(([x, y]) => [x, y + 26]);
  const falls: Pt[] = [bottom[Math.floor(bottom.length * 0.3)], bottom[Math.floor(bottom.length * 0.72)]];

  const inner = blobPoints(r.cx, r.cy, r.rx, r.ry, r.seed, 0.86, 72);
  const avoid = PLACES.filter((p) => p.region === r.id);
  const trees: Pt[] = [];
  const tr = rng(r.seed + 7);
  for (let k = 0; k < 900 && trees.length < Math.round(r.rx / 7); k++) {
    const p: Pt = [r.cx + (tr() * 2 - 1) * r.rx, r.cy + (tr() * 2 - 1) * r.ry];
    if (!inside(p, inner)) continue;
    if (avoid.some((a) => Math.abs(a.x - p[0]) < 135 && p[1] > a.y - 110 && p[1] < a.y + 150)) continue;
    if (Math.abs(p[0] - r.labelAt[0]) < 260 && Math.abs(p[1] - (r.cy - r.ry * 0.62)) < 60) continue;
    if (trees.some((t) => Math.hypot(t[0] - p[0], t[1] - p[1]) < 34)) continue;
    trees.push(p);
  }
  trees.sort((a, b) => a[1] - b[1]);
  return { top: smoothPath(pts), cliff: smoothPath(cliffPts), under, falls, trees, poly: pts };
}

const Islands = memo(function Islands() {
  const geos = useMemo(() => REGIONS.map((r) => ({ r, g: islandGeo(r) })), []);
  return (
    <g>
      {geos.map(({ r, g }) => (
        <g key={r.id} className="island">
          <path d={g.under} fill="url(#rock)" />
          <path d={g.under} fill="none" stroke="rgba(255,255,255,.06)" strokeWidth="2" />
          {g.falls.map(([x, y], i) => (
            <g key={i} className="fall">
              <rect x={x - 9} y={y + 10} width="18" height={r.ry * 0.9} fill="url(#fall)" />
              <line x1={x - 3} y1={y + 10} x2={x - 3} y2={y + r.ry * 0.85} className="fall-line" />
              <line x1={x + 4} y1={y + 10} x2={x + 4} y2={y + r.ry * 0.8} className="fall-line b" />
            </g>
          ))}
          <path d={g.cliff} fill="#4d5a45" />
          <path d={g.top} fill="url(#grass)" stroke="#2f3a2b" strokeWidth="3" />
          <clipPath id={`rclip-${r.id}`}>
            <path d={g.top} />
          </clipPath>
          <g clipPath={`url(#rclip-${r.id})`}>
            <path d={blob(r, 0.7)} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="2" />
            <path d={blob(r, 0.45)} fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.1)" strokeWidth="2" />
            <path d={g.top} fill="none" stroke="rgba(0,0,0,.22)" strokeWidth="40" />
          </g>
          {g.trees.map(([x, y], i) => (
            <Tree key={i} x={x} y={y} s={0.8 + ((i * 37) % 10) / 22} />
          ))}
        </g>
      ))}
    </g>
  );
});

const blob = (r: Region, k: number) => smoothPath(blobPoints(r.cx + 20, r.cy - 10, r.rx, r.ry, r.seed + 2, k, 64));

function Tree({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cy="4" rx="14" ry="5" fill="rgba(0,0,0,.22)" />
      <path d="M0 -44 L15 -12 L-15 -12Z" fill="#3f5a45" />
      <path d="M0 -30 L18 2 L-18 2Z" fill="#344c3a" />
      <path d="M0 -44 L-15 -12 L-4 -12Z M0 -30 L-18 2 L-6 2Z" fill="rgba(255,255,255,.08)" />
    </g>
  );
}

const Banners = memo(function Banners() {
  return (
    <g pointerEvents="none">
      {REGIONS.map((r) => {
        const top = Math.min(...blobPoints(r.cx, r.cy, r.rx, r.ry, r.seed, 1, 72).map((p) => p[1]));
        return <IslandBanner key={r.id} r={r} y={top - 6} />;
      })}
    </g>
  );
});

function IslandBanner({ r, y }: { r: Region; y: number }) {
  const w = Math.max(300, r.name.length * 26);
  return (
    <g transform={`translate(${r.cx} ${y})`} className="island-banner">
      <path d={`M${-w / 2 - 34} 6 L${-w / 2} -26 L${-w / 2} 38 Z M${w / 2 + 34} 6 L${w / 2} -26 L${w / 2} 38 Z`} fill="#14233a" stroke="var(--gold)" strokeWidth="2" />
      <rect x={-w / 2} y={-30} width={w} height={64} rx="4" fill="#0f1b2e" stroke="var(--gold)" strokeWidth="2.5" />
      <text y="8" className="rb-name">{r.name}</text>
      <text y="26" className="rb-sub">{r.real}</text>
    </g>
  );
}

/* ---------------- cloud sea ---------------- */

const CloudSea = memo(function CloudSea() {
  const puffs = useMemo(() => {
    const r = rng(77);
    return Array.from({ length: 26 }, (_, i) => ({
      x: (i / 25) * (WORLD.w + 400) - 200 + (r() - 0.5) * 80,
      y: 1430 + r() * 170,
      rx: 220 + r() * 160,
      ry: 80 + r() * 50,
      o: 0.55 + r() * 0.35,
      d: r() * -20,
    }));
  }, []);
  return (
    <g className="cloud-sea" pointerEvents="none">
      <rect x={-400} y={1500} width={WORLD.w + 800} height={600} fill="url(#seaFade)" />
      {puffs.map((p, i) => (
        <ellipse key={i} cx={p.x} cy={p.y} rx={p.rx} ry={p.ry} fill="url(#puff)" opacity={p.o} style={{ animationDelay: `${p.d}s` }} />
      ))}
    </g>
  );
});

const Mist = memo(function Mist() {
  return (
    <g pointerEvents="none" className="mist">
      {[
        [1350, 760, 420, 70],
        [260, 900, 360, 60],
        [2150, 1050, 380, 70],
        [1500, 300, 300, 50],
      ].map(([x, y, rx, ry], i) => (
        <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill="url(#puff)" opacity=".35" style={{ animationDelay: `${i * -4}s` }} />
      ))}
    </g>
  );
});

/* ---------------- fireflies (only visible at night, see .tod-night) ---------------- */

const Fireflies = memo(function Fireflies() {
  const flies = useMemo(() => {
    const r = rng(31);
    return REGIONS.flatMap((reg) =>
      Array.from({ length: Math.round(reg.rx / 22) }, () => ({
        x: reg.cx + (r() * 2 - 1) * reg.rx * 0.85,
        y: reg.cy + (r() * 2 - 1) * reg.ry * 0.8 - 20,
        s: 2.2 + r() * 2.4,
        d: r() * -6,
        t: 4 + r() * 5,
      })),
    );
  }, []);
  return (
    <g className="fireflies" pointerEvents="none">
      {flies.map((f, i) => (
        <circle key={i} cx={f.x} cy={f.y} r={f.s} className="firefly" style={{ animationDelay: `${f.d}s`, animationDuration: `${f.t}s` }} />
      ))}
    </g>
  );
});

/* ---------------- fog over undiscovered regions ---------------- */

export function Clouds({ discovered }: { discovered: Set<RegionId> }) {
  return (
    <AnimatePresence>
      {REGIONS.filter((r) => !discovered.has(r.id)).map((r) => (
        <motion.g
          key={r.id}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.25, transition: { duration: 1.6, ease: "easeOut" } }}
          style={{ transformOrigin: `${r.cx}px ${r.cy}px` }}
          className="fog"
          pointerEvents="none"
        >
          {CLOUD_PUFFS.map(([dx, dy, s], i) => (
            <ellipse
              key={i}
              cx={r.cx + dx * r.rx}
              cy={r.cy + dy * r.ry}
              rx={r.rx * 0.56 * s}
              ry={r.ry * 0.52 * s}
              fill="url(#cloud)"
              className="puff"
              style={{ animationDelay: `${i * -1.7}s` }}
            />
          ))}
        </motion.g>
      ))}
    </AnimatePresence>
  );
}

const CLOUD_PUFFS: [number, number, number][] = [
  [-0.55, -0.2, 1], [0, -0.4, 1.2], [0.5, -0.15, 1.05], [-0.3, 0.35, 1.1], [0.35, 0.4, 1], [0, 0.05, 1.4], [-0.8, 0.2, 0.7], [0.82, 0.18, 0.75],
];

/* ---------------- routes ---------------- */

function Trails({ visited }: { visited: Set<string> }) {
  return (
    <g pointerEvents="none">
      {VOYAGE.slice(1).map((id, i) => {
        const a = placeById(VOYAGE[i]);
        const b = placeById(id);
        const sea = a.region !== b.region;
        const path = arc([a.x, a.y], [b.x, b.y], sea ? 0.22 : 0.1);
        const done = visited.has(a.id) && visited.has(b.id);
        return (
          <g key={id}>
            <path d={path.d} fill="none" stroke="rgba(240,226,196,.28)" strokeWidth="3" strokeDasharray="3 12" strokeLinecap="round" />
            {done && (
              <>
                <path d={path.d} fill="none" stroke="rgba(240,180,76,.25)" strokeWidth="14" strokeLinecap="round" />
                <path d={path.d} fill="none" stroke="var(--gold)" strokeWidth="3.5" strokeDasharray="10 14" strokeLinecap="round" className="trail-flow" />
              </>
            )}
          </g>
        );
      })}
    </g>
  );
}

/* ---------------- landmarks ---------------- */

type State = "current" | "visited" | "fog" | "new";

function Landmark({ place, state, n, onSelect }: { place: Place; state: State; n: number; onSelect: (id: string) => void }) {
  const name = state === "fog" ? "Uncharted" : place.name;
  const lw = Math.max(190, name.length * 13 + 50, (place.kicker.length + 4) * 8.4 + 40);
  return (
    <g
      transform={`translate(${place.x} ${place.y})`}
      className={`landmark is-${state}`}
      role="button"
      tabIndex={0}
      aria-label={`${place.name}, ${place.kicker}. Press to travel.`}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(place.id);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(place.id);
        }
      }}
    >
      <circle r="95" cy="-10" fill="transparent" />
      <g className="lm-lift">
        {state !== "fog" && <circle cy="-30" r="80" fill="url(#warm)" className="lm-glow" />}
        <ellipse cy="18" rx="66" ry="20" fill="#2b3346" />
        <ellipse cy="12" rx="66" ry="20" fill="#59627a" />
        <ellipse cy="10" rx="56" ry="15" fill="#6d7690" />
        <g transform="translate(0 -26) scale(1.22)" className={state === "fog" ? "lm-silhouette" : ""}>
          <Glyph kind={place.glyph} />
        </g>
        {state === "new" && (
          <g transform="translate(40 -96)" className="badge-bounce">
            <circle r="16" fill="var(--accent)" stroke="#0f1b2e" strokeWidth="3" />
            <text y="7" className="badge-txt">!</text>
          </g>
        )}
        {state === "fog" && (
          <g transform="translate(0 -40)">
            <circle r="26" fill="#0f1b2e" stroke="var(--gold)" strokeWidth="2.5" />
            <path d="M-8 -2 v-5 a8 8 0 0 1 16 0 v5" fill="none" stroke="var(--gold)" strokeWidth="3" />
            <rect x="-11" y="-2" width="22" height="16" rx="3" fill="var(--gold)" />
          </g>
        )}
        {(state === "visited" || state === "current") && (
          <g transform="translate(46 -86)">
            <circle r="14" fill="var(--gold)" stroke="#0f1b2e" strokeWidth="3" />
            <path d="M-6 0 l4 4.5 l8 -9" fill="none" stroke="#0f1b2e" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
      </g>
      <g transform="translate(0 64)" className="lm-banner">
        <path d="M-9 -26 L0 -36 L9 -26Z" fill="#0f1b2e" stroke="var(--gold)" strokeWidth="2" />
        <rect x={-lw / 2} y={-26} width={lw} height={56} rx="6" fill="#0f1b2e" stroke="var(--gold)" strokeWidth="2" />
        <rect x={-lw / 2 + 4} y={-22} width={lw - 8} height={48} rx="4" fill="none" stroke="rgba(240,180,76,.25)" />
        <text y="0" className="lm-name">{name}</text>
        <text y="19" className="lm-kick">
          {n}. {state === "fog" ? "Locked" : place.kicker}
        </text>
      </g>
    </g>
  );
}

/* ---------------- the map ---------------- */

export function RealmMap({ visited, current, target, discovered, avatarX, avatarY, onSelect, index }: Props) {
  return (
    <svg width={WORLD.w} height={WORLD.h} viewBox={`0 0 ${WORLD.w} ${WORLD.h}`} className="world realm" aria-label="Map of Luccas Evans' career">
      <defs>
        <linearGradient id="rock" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5a5f78" />
          <stop offset="45%" stopColor="#363b55" />
          <stop offset="100%" stopColor="#1a1e33" stopOpacity="0.2" />
        </linearGradient>
        <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#b7c49a" />
          <stop offset="100%" stopColor="#8d9f73" />
        </linearGradient>
        <linearGradient id="fall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d8ecf7" stopOpacity=".85" />
          <stop offset="100%" stopColor="#d8ecf7" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="puff">
          <stop offset="0%" stopColor="#e6ecf5" stopOpacity="1" />
          <stop offset="60%" stopColor="#c9d3e6" stopOpacity=".7" />
          <stop offset="100%" stopColor="#c9d3e6" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="seaFade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#c9d3e6" stopOpacity="0" />
          <stop offset="40%" stopColor="#b9c3da" stopOpacity=".85" />
          <stop offset="100%" stopColor="#9aa6c4" stopOpacity="1" />
        </linearGradient>
        <radialGradient id="warmNight">
          <stop offset="0%" stopColor="#ffd88a" stopOpacity=".8" />
          <stop offset="45%" stopColor="#ffc46a" stopOpacity=".35" />
          <stop offset="100%" stopColor="#ffc46a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="warm">
          <stop offset="0%" stopColor="#ffcf7a" stopOpacity=".55" />
          <stop offset="100%" stopColor="#ffcf7a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="cloud">
          <stop offset="0%" stopColor="#dfe6f0" stopOpacity="1" />
          <stop offset="65%" stopColor="#c8d2e3" stopOpacity=".95" />
          <stop offset="100%" stopColor="#c8d2e3" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="beam" x1="0" x2="1">
          <stop offset="0%" stopColor="var(--gold)" stopOpacity=".75" />
          <stop offset="100%" stopColor="var(--gold)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="beamL" x1="1" x2="0">
          <stop offset="0%" stopColor="var(--gold)" stopOpacity=".75" />
          <stop offset="100%" stopColor="var(--gold)" stopOpacity="0" />
        </linearGradient>
      </defs>

      <Mist />
      <Islands />
      <CloudSea />
      <Banners />
      <Trails visited={visited} />
      <Fireflies />
      <Clouds discovered={discovered} />

      {[...PLACES]
        .sort((a, b) => a.y - b.y)
        .map((p) => {
          const state: State = p.id === current ? "current" : visited.has(p.id) ? "visited" : discovered.has(p.region) ? "new" : "fog";
          return <Landmark key={p.id} place={p} state={state} n={index[p.id]} onSelect={onSelect} />;
        })}

      {target && (
        <g transform={`translate(${placeById(target).x} ${placeById(target).y})`} pointerEvents="none">
          <circle r="70" className="target-ring" />
        </g>
      )}

      <motion.g style={{ x: avatarX, y: avatarY }} className="avatar" pointerEvents="none">
        <circle r="30" className="avatar-pulse" />
        <g transform="translate(0 -92)">
          <g className="avatar-pin">
            <path d="M0 -6 C-14 -26 -16 -46 0 -54 C16 -46 14 -26 0 -6Z" fill="var(--accent)" stroke="#0f1b2e" strokeWidth="3" />
            <circle cy="-37" r="7" fill="var(--paper)" stroke="#0f1b2e" strokeWidth="2.4" />
          </g>
        </g>
      </motion.g>
    </svg>
  );
}
