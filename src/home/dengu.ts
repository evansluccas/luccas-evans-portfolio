/**
 * Dengu, the Shiba Inu who lives in the study. He wanders the floor on his own (same walkable area and
 * pathfinding as the traveler), sits, naps, sometimes trots over to the traveler, and can be greeted.
 * Sprites: public/home/dengu.webp (8 cols x 4 rows: walk toward, walk away, sit, lie), cut by scripts/cut-sprites.py --dengu.
 */
import { SPAWN, dogFree, findPath, type Facing, type P } from "./scene";

export const DOG = { src: "/home/dengu.webp", cellW: 100, cellH: 84, foot: 3 };
/** Walk cycles have 8 frames; one frame every STRIDE px walked keeps the paws in step with the floor. */
const WALK_FRAMES = 8, STRIDE = 8.5;
const ROW = { walkFront: 0, walkBack: 1, sit: 2, lie: 3 };
const SPEED = 105; // px/s, a relaxed trot
const NEAR_TRAVELER = 58; // how close he comes when he visits

type Mode = "walk" | "sit" | "lie";
export type Dog = {
  pos: P;
  path: P[];
  facing: Facing;
  mode: Mode;
  /** seconds left in the current sit / lie */
  rest: number;
  /** animation clock */
  t: number;
  /** seconds in the current mode */
  since: number;
  /** px walked, drives the walk cycle */
  walked: number;
  /** seconds of greeting left: hearts and a happy wag */
  greet: number;
  /** after a nap, the next stop is the traveler */
  visit: boolean;
};

export function newDog(): Dog {
  return { pos: [SPAWN[0] + 120, SPAWN[1] - 50], path: [], facing: "dl", mode: "sit", rest: 3, t: 0, since: 0, walked: 0, greet: 0, visit: false };
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** A random spot on the floor he can actually reach. */
function wanderTarget(from: P): P | null {
  for (let i = 0; i < 30; i++) {
    const p: P = [rand(140, 1140), rand(470, 860)];
    if (Math.hypot(p[0] - from[0], p[1] - from[1]) < 120 || !dogFree(p)) continue;
    const path = findPath(from, p, dogFree);
    if (path?.length) return p;
  }
  return null;
}

/** A free spot beside the traveler, on the side he's coming from. */
function besideTraveler(from: P, traveler: P): P | null {
  const side = from[0] < traveler[0] ? -1 : 1;
  for (const [dx, dy] of [[side * NEAR_TRAVELER, 12], [side * NEAR_TRAVELER, -14], [-side * NEAR_TRAVELER, 12], [0, 40]]) {
    const p: P = [traveler[0] + dx, traveler[1] + dy];
    if (dogFree(p)) return p;
  }
  return null;
}

function walkTo(d: Dog, target: P | null) {
  const path = target && findPath(d.pos, target, dogFree);
  if (path?.length) {
    d.path = path;
    d.mode = "walk";
    d.since = 0;
  } else {
    d.mode = "sit";
    d.since = 0;
    d.rest = rand(2, 4);
  }
}

const facingTo = (dx: number, dy: number): Facing => (dy >= 0 ? (dx >= 0 ? "dr" : "dl") : dx >= 0 ? "ur" : "ul");

export function updateDog(d: Dog, dt: number, traveler: P) {
  d.t += dt;
  d.since += dt;
  d.greet = Math.max(0, d.greet - dt);
  if (d.mode === "walk") {
    const [tx, ty] = d.path[0];
    const dx = tx - d.pos[0], dy = ty - d.pos[1];
    const dist = Math.hypot(dx, dy), step = SPEED * dt;
    if (dist > 0.5) d.facing = facingTo(dx, dy);
    d.walked += Math.min(dist, step);
    if (dist <= step) {
      d.pos = [tx, ty];
      d.path.shift();
    } else d.pos = [d.pos[0] + (dx / dist) * step, d.pos[1] + (dy / dist) * step];
    if (!d.path.length) {
      // arrived: sit for a bit, or curl up for a nap
      const nap = Math.random() < 0.3;
      d.mode = nap ? "lie" : "sit";
      d.since = 0;
      d.rest = nap ? rand(9, 16) : rand(3, 7);
      lookAt(d, traveler);
    }
    return;
  }
  d.rest -= dt;
  if (d.greet > 0) return; // stays put while being greeted
  if (d.rest <= 0) {
    // every few stops he goes to check on the traveler
    const visit = d.visit || Math.random() < 0.3;
    d.visit = false;
    const near = Math.hypot(traveler[0] - d.pos[0], traveler[1] - d.pos[1]) < NEAR_TRAVELER + 30;
    walkTo(d, visit && !near ? besideTraveler(d.pos, traveler) : wanderTarget(d.pos));
  }
}

function lookAt(d: Dog, p: P) {
  d.facing = facingTo(p[0] - d.pos[0], 1);
}

/** Greeted by the traveler: he turns to them, sits and wags. */
export function greetDog(d: Dog, traveler: P) {
  d.path = [];
  if (d.mode !== "sit") d.since = 0;
  d.mode = "sit"; // even from a nap: he gets up for a visitor
  d.rest = rand(4, 6);
  d.greet = 2.2;
  d.visit = true;
  lookAt(d, traveler);
}

/** Feet box, for clicks on him (image space). */
export function dogHit(d: Dog, [x, y]: P) {
  return x > d.pos[0] - 38 && x < d.pos[0] + 38 && y > d.pos[1] - 66 && y < d.pos[1] + 6;
}

export function drawDog(ctx: CanvasRenderingContext2D, img: HTMLImageElement, d: Dog) {
  const flip = d.facing === "dl" || d.facing === "ul";
  let row: number, frame: number;
  if (d.mode === "walk") {
    row = d.facing === "dr" || d.facing === "dl" ? ROW.walkFront : ROW.walkBack;
    frame = Math.floor(d.walked / STRIDE) % WALK_FRAMES;
  } else if (d.mode === "sit") {
    row = ROW.sit;
    // a slow wag, faster while greeted
    frame = Math.floor(d.t * (d.greet > 0 ? 8 : 1.6)) % 4;
  } else {
    row = ROW.lie;
    // breathing, then eyes closed for most of the nap
    frame = d.since < 2.5 ? Math.floor(d.since * 1.5) % 2 : 2 + (Math.floor(d.since * 0.8) % 2);
  }
  const { cellW: w, cellH: h } = DOG;
  const x = Math.round(d.pos[0]), y = Math.round(d.pos[1]);
  // soft contact shadow
  ctx.save();
  ctx.fillStyle = "rgba(30,16,8,.28)";
  ctx.beginPath();
  ctx.ellipse(x, y - 1, d.mode === "lie" ? 30 : 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(x, 0);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(img, frame * w, row * h, w, h, -w / 2, y - h + DOG.foot, w, h);
  ctx.restore();
  if (d.greet > 0) drawHearts(ctx, x, y - 64, 2.2 - d.greet);
}

/** Little pixel hearts rising above his head. */
const HEART = [".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."];
function drawHearts(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  [0, 0.45, 0.9].forEach((delay, i) => {
    const k = t - delay;
    if (k < 0 || k > 1.3) return;
    const hx = x + [-14, 10, -2][i] + Math.sin(k * 6 + i) * 3, hy = y - k * 34;
    ctx.globalAlpha = Math.max(0, 1 - k / 1.3);
    HEART.forEach((row, ry) =>
      [...row].forEach((c, rx) => {
        if (c !== "#") return;
        ctx.fillStyle = ry === 0 || rx === 0 || rx === 6 ? "#7a1f1a" : "#e0453a";
        ctx.fillRect(Math.round(hx + rx * 2), Math.round(hy + ry * 2), 2, 2);
      }),
    );
    ctx.globalAlpha = 1;
  });
}
