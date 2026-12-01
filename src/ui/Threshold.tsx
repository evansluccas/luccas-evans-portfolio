/** Crossing the threshold: the door into the study, then the host's welcome. */
import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import type { Tod } from "../timeOfDay";

/* ---------- the door ---------- */

const CAPTION = "At the edge of the map stands a small house. Warm light leaks under the door.";

/** Geometry of the pre-rendered assets (scripts/make-door-frames.py), in art pixels of door.webp (1536x1024). */
const ART = { w: 1536, h: 1024 };
const DOOR = { x: 600, y: 256, w: 318, h: 520, frames: 48, cols: 8, maxAngle: 84 };
const LIGHT = { x: 360, y: 700, w: 800, h: 324, levels: 8 };
const FOCUS = { x: 759, y: 520 }; // the middle of the doorway: the camera walks into it
const ART_PIXEL = 3; // the AI art's pixel blocks are ~3 art px wide; dithering uses the same grid

/** Timeline, ms. The door swing and the walk-in overlap a little so it reads as one motion. */
const T = { arrive: 1500, swing: 1900, walkAfter: 1150, walk: 1900, outAfter: 1250, out: 650, rattleEvery: 2600, rattle: 420 };
const TYPED_AT = 250 + CAPTION.length * 28;

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/** The swing, as angle keyframes: unlatch, a small jolt back, a heavy swing, a slight overshoot, rest. */
const SWING: [number, number][] = [[0, 0], [0.1, 7], [0.17, 5], [0.45, 38], [0.8, 76], [0.92, 84], [1, 82]];
function swingAngle(p: number) {
  for (let i = 1; i < SWING.length; i++) {
    const [p1, a1] = SWING[i], [p0, a0] = SWING[i - 1];
    if (p <= p1) return a0 + (a1 - a0) * easeInOut((p - p0) / (p1 - p0));
  }
  return SWING[SWING.length - 1][1];
}

/** 17 ordered-dither tiles (0..16 cells on), each 4x4 blocks of `b` px. */
function ditherTiles(b: number, color: string) {
  return Array.from({ length: 17 }, (_, level) => {
    const c = document.createElement("canvas");
    c.width = c.height = 4 * b;
    const g = c.getContext("2d")!;
    g.fillStyle = color;
    BAYER.forEach((v, i) => v < level && g.fillRect((i % 4) * b, Math.floor(i / 4) * b, b, b));
    return c;
  });
}

function load(src: string) {
  return new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });
}

/**
 * The study's front door at night, played like a pixel-art cutscene on a canvas with smoothing off:
 * pre-rendered door frames, dithered light, a camera that walks into the doorway, and a dithered
 * dissolve into the room. Click / any key skips ahead.
 */
export function Threshold({ onDone }: { onDone: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [typed, setTyped] = useState(0);
  const [open, setOpen] = useState(false);
  const clock = useRef({ start: -1, open: Infinity, walk: Infinity, out: Infinity, end: Infinity });
  const done = useRef(false);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  // schedule from a given open time
  const openAt = (now: number) => {
    const c = clock.current;
    if (c.open !== Infinity && c.open <= now) return;
    c.open = now;
    c.walk = now + T.walkAfter;
    c.out = c.walk + T.outAfter;
    c.end = c.out + T.out;
  };

  useEffect(() => {
    const t: number[] = [];
    for (let i = 1; i <= CAPTION.length; i++) t.push(window.setTimeout(() => setTyped(i), 250 + i * 28));
    return () => t.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    const cv = canvas.current!;
    const ctx = cv.getContext("2d")!;
    let raf = 0, alive = true;
    let tiles: { dark: HTMLCanvasElement[]; cut: HTMLCanvasElement[]; b: number } | null = null;
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(window.innerWidth * dpr);
      cv.height = Math.round(window.innerHeight * dpr);
      const cover = Math.max(cv.width / ART.w, cv.height / ART.h);
      const b = Math.max(2, Math.round(cover * ART_PIXEL));
      tiles = { dark: ditherTiles(b, "#05060c"), cut: ditherTiles(b, "#000"), b };
      // dark until the art has loaded (the room is already mounted underneath)
      ctx.fillStyle = "#05060c";
      ctx.fillRect(0, 0, cv.width, cv.height);
    };
    size();
    window.addEventListener("resize", size);

    Promise.all(["/home/door.webp", "/home/door-inside.webp", "/home/door-frames.webp", "/home/door-light.webp"].map(load)).then(([art, inside, frames, light]) => {
      if (!alive) return;
      const c = clock.current;
      c.start = performance.now();
      if (c.open === Infinity) openAt(c.start + TYPED_AT + 600);
      let wasOpen = false;

      const fillDither = (set: HTMLCanvasElement[], level: number, mode: GlobalCompositeOperation) => {
        const lv = Math.round(clamp(level) * 16);
        if (lv <= 0) return;
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = mode;
        ctx.fillStyle = ctx.createPattern(set[lv], "repeat")!;
        ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.restore();
      };

      const draw = (now: number) => {
        if (!alive) return;
        const W = cv.width, H = cv.height;
        const t = now - c.start;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = "source-over";
        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = "#05060c";
        ctx.fillRect(0, 0, W, H);

        // camera: cover the screen, settle in on arrival, then walk into the doorway
        const cover = Math.max(W / ART.w, H / ART.h);
        const arrive = easeOut(clamp(t / T.arrive));
        const walk = easeInOut(clamp((now - c.walk) / T.walk));
        const zoom = (1.05 - 0.05 * arrive) * (1 + 2.4 * walk);
        const s = cover * zoom;
        const fx0 = (W - ART.w * cover) / 2 + FOCUS.x * cover, fy0 = (H - ART.h * cover) / 2 + FOCUS.y * cover;
        const fx = fx0 + (W / 2 - fx0) * walk, fy = fy0 + (H / 2 - fy0) * walk + (1 - arrive) * 0.012 * H;
        // whole device pixels per frame keep the pixel grid from swimming
        ctx.setTransform(s, 0, 0, s, Math.round(fx - FOCUS.x * s), Math.round(fy - FOCUS.y * s));
        ctx.drawImage(art, 0, 0);

        // the door: the study behind it, then the leaf at the current frame
        const swing = clamp((now - c.open) / T.swing);
        let angle = swing > 0 ? swingAngle(swing) : 0;
        if (swing <= 0 && t > 1200) {
          const r = (t - 1200) % T.rattleEvery; // a rattle now and then, as if someone inside is coming
          if (r < T.rattle) angle = [0, 2, 3.5, 2, 3, 1.5, 0.5][Math.floor((r / T.rattle) * 7)];
        }
        const f = Math.round((angle / DOOR.maxAngle) * (DOOR.frames - 1));
        if (f > 0) ctx.drawImage(inside, DOOR.x, DOOR.y);
        const fc = f % DOOR.cols, fr = Math.floor(f / DOOR.cols);
        ctx.drawImage(frames, fc * DOOR.w, fr * DOOR.h, DOOR.w, DOOR.h, DOOR.x, DOOR.y, DOOR.w, DOOR.h);

        // light spilling onto the step and the cobbles, in dithered steps
        const lv = Math.round(clamp(angle / 70) * LIGHT.levels);
        if (lv > 0) {
          ctx.globalCompositeOperation = "lighter";
          ctx.drawImage(light, 0, (lv - 1) * LIGHT.h, LIGHT.w, LIGHT.h, LIGHT.x, LIGHT.y, LIGHT.w, LIGHT.h);
          ctx.globalCompositeOperation = "source-over";
        }

        // arrival: dithered from the dark; exit: dithered dissolve into the room behind
        fillDither(tiles!.dark, 1 - arrive, "source-over");
        fillDither(tiles!.cut, clamp((now - c.out) / T.out), "destination-out");

        if (!wasOpen && now >= c.open) {
          wasOpen = true;
          setOpen(true);
        }
        if (now >= c.end) {
          if (!done.current) {
            done.current = true;
            doneRef.current();
          }
          return;
        }
        raf = requestAnimationFrame(draw);
      };
      raf = requestAnimationFrame(draw);
    });
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
    };
  }, []);

  // skip: first press opens the door now, a second one walks straight in
  const skip = useCallback(() => {
    const c = clock.current, now = performance.now();
    setTyped(CAPTION.length);
    if (c.start < 0 || now < c.open) return openAt(now);
    if (now < c.walk) {
      c.walk = now;
      c.out = now + T.outAfter;
      c.end = c.out + T.out;
    } else if (now < c.out) {
      c.out = now;
      c.end = now + T.out;
    }
  }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      skip();
    };
    window.addEventListener("keydown", k, true);
    return () => window.removeEventListener("keydown", k, true);
  }, [skip]);

  return (
    <div className={`threshold ${open ? "is-open" : ""}`} onClick={skip} aria-label="Entering the study">
      <canvas ref={canvas} className="th-canvas" aria-hidden />
      <p className="th-caption">
        {CAPTION.slice(0, typed)}
        <i className="caret" />
      </p>
      <p className="th-skip">Click or press any key</p>
    </div>
  );
}

/* ---------- the host's welcome ---------- */

const GREET: Record<Tod, string> = {
  day: "Ah, an early traveler! Come in, the morning light is best in here.",
  dusk: "Ah, a traveler! Come in, come in. You're just in time for the golden hour.",
  night: "Ah, a traveler, and so late! Come in, out of the dark. The fire is already lit.",
};

/** The pages of the welcome; the last one carries the choices. */
const pages = (tod: Tod) => [
  GREET[tod],
  "Welcome to my house. I'm Luccas, and this study is where I keep everything I've gathered on the road: eight years of building products, a startup of my own, and lately, a lot of AI.",
  "Feel free to wander. Every object in here holds a piece of the story: the books, the map above the fire, even the mirror. Walk up to one and press E, or just click it.",
];

export function WelcomeDialog({ tod, reduced, onVoyage, onClose }: { tod: Tod; reduced: boolean; onVoyage: () => void; onClose: () => void }) {
  const all = useRef(pages(tod)).current;
  return (
    <HostDialog
      label="Welcome"
      pages={all}
      portrait="/home/portrait-luccas.webp"
      name="Luccas"
      role="your host"
      reduced={reduced}
      primary={{ label: "Show me the voyage", onClick: onVoyage }}
      secondary={{ label: "I'll look around", onClick: onClose }}
      onClose={onClose}
    />
  );
}

/* ---------- Dengu ---------- */

/** The first time you say hi: who he is. */
const DENGU_FIRST = [
  "Oh, you've met Dengu! He's our Shiba Inu, and the real owner of this house. I just pay the rent.",
  "He came home as a tiny puppy, and he's been on quality control ever since: my pillows, my meetings, and now, apparently, you.",
];
/** After that, one line each time. */
const DENGU_MORE = [
  "Dengu approves of you. That's rare: Shibas are famously picky.",
  "Fair warning: he'll act like he's ignoring you, then sit right next to you. Classic Shiba.",
  "If you ever lose him, check the bed. His favorite spot is my pillow.",
  "That's the Shiba smile. He knows exactly what he's doing.",
  "He supervises most of my work from the nearest lap available.",
];

export function DenguDialog({ count, reduced, onMemories, onClose }: { count: number; reduced: boolean; onMemories: () => void; onClose: () => void }) {
  const all = useRef(count <= 1 ? DENGU_FIRST : [DENGU_MORE[(count - 2) % DENGU_MORE.length]]).current;
  return (
    <HostDialog
      label="Dengu"
      pages={all}
      portrait="/home/portrait-dengu.webp"
      name="Dengu"
      role="the Shiba who runs the house"
      reduced={reduced}
      primary={{ label: "Pet him", onClick: onClose }}
      secondary={{ label: "See his memories", onClick: onMemories }}
      onClose={onClose}
    />
  );
}

/* ---------- the dialogue box ---------- */

type Action = { label: string; onClick: () => void };

/** An RPG dialogue box: portrait, name, typed pages; the last page carries two choices. */
function HostDialog({ label, pages: all, portrait, name, role, reduced, primary, secondary, onClose }: {
  label: string; pages: string[]; portrait: string; name: string; role: string; reduced: boolean; primary: Action; secondary: Action; onClose: () => void;
}) {
  const [page, setPage] = useState(0);
  const [n, setN] = useState(reduced ? all[0].length : 0);
  const text = all[page];
  const full = n >= text.length;
  const last = page === all.length - 1;

  useEffect(() => {
    if (full) return;
    const t = window.setTimeout(() => setN((x) => x + (text[x] === " " ? 2 : 1)), /[,.!:]/.test(text[n - 1] ?? "") ? 160 : 22);
    return () => clearTimeout(t);
  }, [n, full, text]);

  const advance = useCallback(() => {
    if (!full) return setN(text.length);
    if (!last) {
      setPage((p) => p + 1);
      setN(reduced ? all[page + 1].length : 0);
    }
  }, [full, last, text, reduced, all, page]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key === "Enter" || e.key === " " || e.key === "e" || e.key === "E") {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (last && full) return e.key === "Enter" ? primary.onClick() : onClose();
        advance();
      }
    };
    window.addEventListener("keydown", k, true);
    return () => window.removeEventListener("keydown", k, true);
  }, [advance, last, full, onClose, primary]);

  return (
    <motion.div
      className="host"
      role="dialog"
      aria-label={label}
      initial={{ y: 60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 40, opacity: 0 }}
      transition={{ type: "spring", stiffness: 240, damping: 26 }}
      onClick={() => !(last && full) && advance()}
    >
      <div className="host-portrait" aria-hidden>
        <img src={portrait} alt="" />
      </div>
      <div className="host-body">
        <p className="host-name">
          {name} <small>· {role}</small>
        </p>
        <p className="host-line" aria-live="polite">
          {text.slice(0, n)}
          {!full && <i className="caret" />}
        </p>
        {last && full ? (
          <div className="narr-actions">
            <button className="start small" onClick={primary.onClick} autoFocus>
              {primary.label}
            </button>
            <button className="ghost" onClick={secondary.onClick}>
              {secondary.label}
            </button>
          </div>
        ) : (
          <p className="host-next">
            <span className="host-dots">
              {all.map((_, i) => (
                <i key={i} className={i === page ? "on" : ""} />
              ))}
            </span>
            {full ? "Click to continue ▸" : "Click to skip"}
          </p>
        )}
      </div>
    </motion.div>
  );
}
