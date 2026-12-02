/**
 * EXPERIMENT: the pixel home, built on AI-generated original art.
 * Geometry lives in layout.json (image coordinates of the 1280×960 room).
 * Edit it and check with: python3 scripts/viz-layout.py out.png
 */
import layout from "./layout.json";

export type P = [number, number];
export type Look = "a" | "b";
export type Facing = "dr" | "dl" | "ur" | "ul";
export type InteractId = "bookshelf" | "mirror" | "armchair" | "desk" | "door" | "painting" | "trophies";

export const ROOM = layout.image;
export const SPAWN = layout.spawn as P;
export const PROPS = layout.props.map((p) => ({ name: p.name, foot: p.foot as P[], sil: (p as { sil?: number[][] }).sil as P[] | undefined }));
export const INTERACTABLES = layout.interactables as {
  id: InteractId; label: string; hint: string; icon: string; stand: P; face: Facing; anchor: P; hit: P[]; zone?: P[];
}[];

/** Where the traveler sits for an interaction; `cover` is the furniture redrawn in front of them. */
/** flip mirrors the pose so it faces the same way as the furniture (the armchair faces down-right). */
export type Seat = { at: P; facing: Facing; row: number; period: number; flip: boolean; cover: P[][] };
export const SEATS = layout.seats as unknown as Record<"armchair" | "desk", Seat>;
export const SEAT_OF: Partial<Record<InteractId, keyof typeof SEATS>> = { armchair: "armchair", desk: "desk" };
export const MIRROR = layout.mirror as unknown as { glass: P[]; center: P; stand: P };

/* ---------------- sprites ---------------- */

export const SHEET = { cellW: 150, cellH: 190, cols: 3, scale: 0.8 };
/** Row of each facing in the sheet (the generated sheets put them in this order). */
export const ROWS: Record<Look, Record<Facing, number>> = {
  a: { dr: 0, dl: 1, ur: 2, ul: 3 },
  b: { dr: 0, dl: 1, ur: 2, ul: 3 },
};
export const sheetSrc = (look: Look) => `/home/traveler-${look}.webp`;
export function drawTraveler(ctx: CanvasRenderingContext2D, img: HTMLImageElement, look: Look, facing: Facing, frame: number, x: number, y: number, k = 1, shadow = true) {
  const { cellW, cellH } = SHEET;
  const scale = SHEET.scale * k;
  const w = cellW * scale, h = cellH * scale;
  if (shadow) {
    // soft contact shadow
    ctx.save();
    ctx.fillStyle = "rgba(30,15,5,.35)";
    ctx.beginPath();
    ctx.ellipse(x, y - 2, 30, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.drawImage(img, frame * cellW, ROWS[look][facing] * cellH, cellW, cellH, x - w / 2, y - h + 3, w, h);
}

/** Seated poses: row 0 at a desk (back view, typing), row 1 reading a book (front view); 2 frames each. */
export const sitSrc = (look: Look) => `/home/traveler-${look}-sit.webp`;
/** Seated cells are bigger; heads were matched to the standing sprite when cutting (scripts/cut-sprites.py). */
export const SIT = { cellW: 200, cellH: 240 };
/** Where the hips touch the seat inside each seated cell (cell px), measured per traveler and row. */
const HIP: Record<Look, [P, P]> = {
  a: [[118, 208], [125, 195]],
  b: [[118, 200], [115, 198]],
};

/** Draw a seated pose so its hips land exactly on (x, y): the seat surface in the room image. */
export function drawSitting(ctx: CanvasRenderingContext2D, img: HTMLImageElement, look: Look, row: number, frame: number, x: number, y: number, flip = false) {
  const k = SHEET.scale;
  const [hx, hy] = HIP[look][row];
  const w = SIT.cellW * k, h = SIT.cellH * k;
  if (!flip) {
    ctx.drawImage(img, frame * SIT.cellW, row * SIT.cellH, SIT.cellW, SIT.cellH, x - hx * k, y - hy * k, w, h);
    return;
  }
  // mirrored: the hip point mirrors too, so the hips still land on (x, y)
  ctx.save();
  ctx.translate(x + hx * k, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(img, frame * SIT.cellW, row * SIT.cellH, SIT.cellW, SIT.cellH, 0, y - hy * k, w, h);
  ctx.restore();
}

/* ---------------- geometry ---------------- */

/** The object the traveler can interact with from where they stand (inside its floor zone; nearest wins). */
export function nearOf(pos: P) {
  const d = (s: P) => Math.hypot(s[0] - pos[0], s[1] - pos[1]);
  const hits = INTERACTABLES.filter((it) => (it.zone ? inside(pos, it.zone) : d(it.stand) < 70));
  return hits.sort((a, b) => d(a.stand) - d(b.stand))[0] ?? null;
}

export function inside([x, y]: P, poly: P[]) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

const FLOOR = layout.floor as P[];
// traveler footprint: an ellipse as wide as the drawn boots (iso floor, so half as tall)
const RX = 20, RY = 10;
const RING: P[] = [[0, 0], ...Array.from({ length: 12 }, (_, i) => [Math.cos((i / 12) * Math.PI * 2) * RX, Math.sin((i / 12) * Math.PI * 2) * RY] as P)];

/** Can the traveler stand here? (inside the floor, clear of every prop footprint) */
export function free([x, y]: P) {
  return RING.every(([dx, dy]) => {
    const p: P = [x + dx, y + dy];
    return inside(p, FLOOR) && !PROPS.some((o) => inside(p, o.foot));
  });
}

/** Topmost y of a polygon along the vertical line at x (clamped into the polygon's x range). */
function topAt(poly: P[], x: number) {
  const xs = poly.map((p) => p[0]);
  const cx = Math.min(Math.max(x, Math.min(...xs) + 1), Math.max(...xs) - 1);
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length];
    if ((ax <= cx && bx >= cx) || (bx <= cx && ax >= cx)) {
      const y = ax === bx ? Math.min(ay, by) : ay + ((cx - ax) * (by - ay)) / (bx - ax);
      best = Math.min(best, y);
    }
  }
  return best;
}

/** Props whose silhouette must be redrawn over a traveler standing at (x, y). */
export function occluders([x, y]: P) {
  const w = (SHEET.cellW * SHEET.scale) / 2, h = SHEET.cellH * SHEET.scale;
  return PROPS.filter((o) => {
    if (!o.sil) return false;
    const xs = o.sil.map((p) => p[0]), ys = o.sil.map((p) => p[1]);
    const overlaps = x + w > Math.min(...xs) && x - w < Math.max(...xs) && y > Math.min(...ys) && y - h < Math.max(...ys);
    return overlaps && y < topAt(o.foot, x);
  });
}

/**
 * Floor cells where furniture would swallow a walker, measured by drawing the sprites in every pose on every
 * 12px floor cell and checking what is left in view (so the maps match what is on screen). The traveler
 * avoids spots where furniture covers them from the feet up past the waist (less than 70% of their height in
 * view: pressed against the back of the desk, only a head would stick out); thin things on a tabletop (the desk
 * lamp) don't count, since they don't cover from the floor up. Lone blocked cells are released so walking never
 * snags on a single pixel; Dengu, much shorter, avoids spots where more than a fifth of him is hidden, with a narrow pass by
 * the fireplace (behind the desk lamp) allowed down to 40%, or the right side of the room would be cut off.
 */
const hiddenSet = (h: { cell: number; cells: number[][] }) => {
  const set = new Set(h.cells.map(([gx, gy]) => gx + "," + gy));
  return (p: P) => set.has(Math.floor(p[0] / h.cell) + "," + Math.floor(p[1] / h.cell));
};
const travelerHidden = hiddenSet(layout.travelerHidden);
const dogHidden = hiddenSet(layout.dogHidden);
/** Where the traveler may stand: clear floor, out of the spots where furniture would hide most of them. */
export const walkFree = (p: P) => free(p) && !travelerHidden(p);
/** Where Dengu may walk. */
export const dogFree = (p: P) => free(p) && !dogHidden(p);

/* ---------------- pathfinding (A* on a fine grid + string pulling) ---------------- */

type CanStand = (p: P) => boolean;
const G = 12; // grid cell (px)
const GW = Math.ceil(ROOM.w / G), GH = Math.ceil(ROOM.h / G);
/** One walkability grid per rule (the traveler's, Dengu's), built on first use. */
const grids = new Map<CanStand, Uint8Array>();
function gridFor(can: CanStand) {
  let g = grids.get(can);
  if (!g) {
    g = new Uint8Array(GW * GH);
    for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) g[gy * GW + gx] = can([gx * G + G / 2, gy * G + G / 2]) ? 1 : 0;
    grids.set(can, g);
  }
  return g;
}
const cellOf = ([x, y]: P): P => [Math.floor(x / G), Math.floor(y / G)];
const centerOf = ([gx, gy]: P): P => [gx * G + G / 2, gy * G + G / 2];
const okIn = (grid: Uint8Array, gx: number, gy: number) => gx >= 0 && gy >= 0 && gx < GW && gy < GH && grid[gy * GW + gx] === 1;

/** Nearest walkable point to p (searches outward on the grid). */
export function nearestFree(p: P, can: CanStand = walkFree): P | null {
  if (can(p)) return p;
  const grid = gridFor(can);
  const ok = (gx: number, gy: number) => okIn(grid, gx, gy);
  const [cx, cy] = cellOf(p);
  for (let r = 1; r < 30; r++)
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        if (ok(cx + dx, cy + dy)) return centerOf([cx + dx, cy + dy]);
      }
  return null;
}

function lineFree(a: P, b: P, can: CanStand = walkFree) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n = Math.ceil(d / 6);
  for (let k = 1; k <= n; k++) {
    const t = k / n;
    if (!can([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])) return false;
  }
  return true;
}

export function findPath(from: P, to: P, can: CanStand = walkFree): P[] | null {
  const goal = nearestFree(to, can);
  if (!goal) return null;
  if (lineFree(from, goal, can)) return [goal];
  const grid = gridFor(can);
  const ok = (gx: number, gy: number) => okIn(grid, gx, gy);
  const s = cellOf(from), e = cellOf(goal);
  const key = (gx: number, gy: number) => gy * GW + gx;
  const gScore = new Map<number, number>([[key(...s), 0]]);
  const came = new Map<number, number>();
  const open: { k: number; f: number }[] = [{ k: key(...s), f: 0 }];
  const h = (gx: number, gy: number) => Math.hypot(gx - e[0], gy - e[1]);
  const closed = new Set<number>();
  while (open.length) {
    open.sort((a, b) => a.f - b.f);
    const { k } = open.shift()!;
    if (closed.has(k)) continue;
    closed.add(k);
    const gx = k % GW, gy = Math.floor(k / GW);
    if (gx === e[0] && gy === e[1]) {
      const cells: P[] = [];
      let c: number | undefined = k;
      while (c !== undefined) {
        cells.unshift(centerOf([c % GW, Math.floor(c / GW)]));
        c = came.get(c);
      }
      cells[cells.length - 1] = goal;
      // string pulling: keep only the turns we really need
      const path: P[] = [];
      let anchor = from;
      for (let i = 1; i < cells.length; i++) {
        if (!lineFree(anchor, cells[i], can)) {
          path.push(cells[i - 1]);
          anchor = cells[i - 1];
        }
      }
      path.push(goal);
      return path;
    }
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = gx + dx, ny = gy + dy;
        if (!ok(nx, ny) || (dx && dy && (!ok(gx + dx, gy) || !ok(gx, gy + dy)))) continue;
        const nk = key(nx, ny);
        const g = gScore.get(k)! + (dx && dy ? 1.414 : 1);
        if (g < (gScore.get(nk) ?? Infinity)) {
          gScore.set(nk, g);
          came.set(nk, k);
          open.push({ k: nk, f: g + h(nx, ny) });
        }
      }
  }
  return null;
}

/** What a mirror on the left wall shows: the component toward the wall flips. */
export const MIRRORED: Record<Facing, Facing> = { ul: "dr", dr: "ul", dl: "dl", ur: "ur" };

export const facingOf = (dx: number, dy: number): Facing => (dy >= 0 ? (dx >= 0 ? "dr" : "dl") : dx >= 0 ? "ur" : "ul");

/* ---------------- lighting ---------------- */

export const LIGHTS: { at: P; r: number; color: string; night: number; dusk: number; day: number }[] = [
  { at: [968, 500], r: 300, color: "255,150,60", night: 0.55, dusk: 0.16, day: 0.08 }, // fireplace
  { at: [906, 286], r: 70, color: "255,205,120", night: 0.45, dusk: 0.1, day: 0 }, // mantle candle
  { at: [1016, 350], r: 70, color: "255,205,120", night: 0.45, dusk: 0.1, day: 0 },
  { at: [836, 436], r: 80, color: "255,205,120", night: 0.45, dusk: 0.1, day: 0 }, // side table candle
  { at: [306, 664], r: 90, color: "255,205,120", night: 0.5, dusk: 0.12, day: 0 }, // chest candle
  { at: [924, 566], r: 120, color: "255,200,110", night: 0.5, dusk: 0.12, day: 0 }, // desk lamp
  { at: [812, 612], r: 90, color: "110,230,220", night: 0.35, dusk: 0.08, day: 0 }, // laptop
  { at: [42, 470], r: 90, color: "255,190,100", night: 0.45, dusk: 0.1, day: 0 }, // wall lamp
];
export const WINDOW: P[] = [[742, 88], [852, 120], [852, 360], [742, 320]];
export const BEAM: P[] = [[742, 120], [852, 160], [1000, 560], [700, 720], [520, 560]];
