/**
 * The living fireplace: the fire painted in the room, animated from its own pixels (a 12-frame loop made by
 * scripts/make-fire.py), over the opening with the painted flames put out, the iron grate redrawn in front and a
 * few sparks rising.
 */
export const HEARTH = {
  fire: "/home/fire.webp",
  base: "/home/fire-base.webp",
  front: "/home/fire-front.webp",
  patchAt: [920, 425] as const, // fire-base / fire-front top-left (room px)
  frame: { w: 90, h: 105, count: 12 }, // each frame covers the whole patch
  fireAt: [920, 425] as const,
  fps: 10,
};

/**
 * The five candle flames, animated the same way (scripts/make-candles.py): one row per candle in candles.webp,
 * FRAMES opaque frames of its box (the wall with the flame on it), each candle at its own pace.
 */
export const CANDLES = {
  src: "/home/candles.webp",
  frames: 12,
  fps: 8,
  boxes: [
    { x: 896, y: 254, w: 18, h: 26, row: 0 }, // mantelpiece, tall
    { x: 919, y: 293, w: 15, h: 19, row: 26 }, // mantelpiece, short
    { x: 1009, y: 333, w: 15, h: 18, row: 45 }, // mantelpiece, right
    { x: 829, y: 421, w: 15, h: 17, row: 63 }, // side table
    { x: 297, y: 641, w: 16, h: 25, row: 80 }, // chest
  ],
};

export function drawCandles(ctx: CanvasRenderingContext2D, img: HTMLImageElement, t: number) {
  const beat = Math.floor((t / 1000) * CANDLES.fps);
  CANDLES.boxes.forEach((b, i) => {
    const f = (beat + i * 5) % CANDLES.frames; // out of step with each other
    ctx.drawImage(img, f * b.w, b.row, b.w, b.h, b.x, b.y, b.w, b.h);
  });
}

type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number };

export function createSparks() {
  return [] as Spark[];
}

/** Draw the hearth for this frame; call right after the room image. */
export function drawHearth(
  ctx: CanvasRenderingContext2D,
  img: { fire: HTMLImageElement; base: HTMLImageElement; front: HTMLImageElement },
  t: number,
  dt: number,
  sparks: Spark[],
) {
  const [px, py] = HEARTH.patchAt;
  ctx.drawImage(img.base, px, py);

  // the flames: the loop's frames in order (the flicker is baked into them)
  const { w, h, count } = HEARTH.frame;
  const f = Math.floor((t / 1000) * HEARTH.fps) % count;
  ctx.drawImage(img.fire, f * w, 0, w, h, HEARTH.fireAt[0], HEARTH.fireAt[1], w, h);

  ctx.drawImage(img.front, px, py);

  // sparks: a few embers drifting up from the logs
  if (sparks.length < 7 && Math.random() < dt * 5) {
    sparks.push({ x: 950 + Math.random() * 44, y: 500, vx: (Math.random() - 0.5) * 10, vy: -(28 + Math.random() * 30), life: 0, max: 1 + Math.random() * 1.2, size: Math.random() < 0.3 ? 2 : 1 });
  }
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.life += dt;
    s.x += (s.vx + Math.sin((s.life + i) * 6) * 8) * dt;
    s.y += s.vy * dt;
    if (s.life > s.max || s.y < 432) {
      sparks.splice(i, 1);
      continue;
    }
    const a = 1 - s.life / s.max;
    ctx.fillStyle = s.size > 1 ? `rgba(255,214,120,${a})` : `rgba(255,150,60,${a})`;
    ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
  }
  ctx.restore();
}
