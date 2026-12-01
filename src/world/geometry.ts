/** Procedural coastlines: seeded, smooth, irregular closed shapes. */

function rng(seed: number) {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export type Pt = [number, number];

export function blobPoints(cx: number, cy: number, rx: number, ry: number, seed: number, scale = 1, n = 64): Pt[] {
  const r = rng(seed);
  const waves = Array.from({ length: 6 }, (_, i) => ({ f: i + 2, a: (0.16 / (i + 1)) * (0.6 + r()), p: r() * Math.PI * 2 }));
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    let k = 1;
    for (const w of waves) k += w.a * Math.sin(w.f * t + w.p);
    pts.push([cx + Math.cos(t) * rx * k * scale, cy + Math.sin(t) * ry * k * scale]);
  }
  return pts;
}

/** Closed Catmull-Rom spline through points, emitted as cubic beziers. */
export function smoothPath(pts: Pt[]): string {
  const n = pts.length;
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d + "Z";
}

export const blob = (cx: number, cy: number, rx: number, ry: number, seed: number, scale = 1) =>
  smoothPath(blobPoints(cx, cy, rx, ry, seed, scale));

/** Quadratic arc between two points; bulge is perpendicular offset as a fraction of distance. */
export function arc(a: Pt, b: Pt, bulge = 0.22) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const c: Pt = [mx - dy * bulge, my + dx * bulge];
  return {
    d: `M${a[0]},${a[1]} Q${c[0]},${c[1]} ${b[0]},${b[1]}`,
    at(t: number): Pt {
      const u = 1 - t;
      return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
    },
    len: Math.hypot(dx, dy),
  };
}
