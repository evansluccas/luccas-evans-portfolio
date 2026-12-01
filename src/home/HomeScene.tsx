/**
 * EXPERIMENT: a walkable 2.5D pixel-art home (branch experiment/pixel-home).
 * Click anywhere to walk (or use arrows / WASD); walk up to a sign to open that part of the portfolio.
 */
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import type { Tod } from "../timeOfDay";
import { PixelIcon } from "../ui/PixelIcon";
import {
  BEAM, INTERACTABLES, LIGHTS, ROOM, SPAWN, SHEET, WINDOW, drawTraveler, facingOf, findPath, free, inside, nearOf, occluders, sheetSrc,
  type Facing, type InteractId, type Look, type P,
} from "./scene";

type Props = { look: Look; tod: Tod; paused: boolean; onInteract: (id: InteractId) => void };

const SPEED = 230; // px per second (image space)
const WALK = [1, 0, 2, 0]; // sheet columns: step L, idle, step R, idle

const loadImg = (src: string) =>
  new Promise<HTMLImageElement>((res) => {
    const i = new Image();
    i.onload = () => res(i);
    i.src = src;
  });

function poly(ctx: CanvasRenderingContext2D, pts: P[]) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

export function HomeScene({ look, tod, paused, onInteract }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const prompt = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.9);
  const [near, setNear] = useState<InteractId | null>(null);
  const [ready, setReady] = useState(false);
  const st = useRef({
    pos: [...SPAWN] as P,
    path: [] as P[],
    facing: "dr" as Facing,
    walking: false,
    walkT: 0,
    pending: null as InteractId | null,
    keys: new Set<string>(),
  });
  const onInteractRef = useRef(onInteract);
  onInteractRef.current = onInteract;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  // fit the room into the space left free (shrinks when a side panel opens)
  const box = useRef<HTMLDivElement>(null);
  const boxW = useRef(0);
  const stage = useRef<HTMLDivElement>(null);
  const scaleRef = useRef(scale);
  scaleRef.current = scale;
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      boxW.current = width;
      // phones: show the room bigger than the screen and let the camera follow the traveler
      const narrow = width < 760;
      setScale(narrow ? Math.min((height * 0.62) / ROOM.h, 0.7) : Math.min(width / ROOM.w, (height - 40) / ROOM.h, 1.25));
    });
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);

  // render loop
  useEffect(() => {
    let raf = 0, alive = true;
    const ctx = canvas.current!.getContext("2d")!;
    Promise.all([loadImg(ROOM.src), loadImg(sheetSrc(look))]).then(([room, sheet]) => {
      if (!alive) return;
      setReady(true);
      const motes = Array.from({ length: 26 }, (_, i) => ({ x: 600 + ((i * 97) % 380), y: 200 + ((i * 53) % 420), s: 0.4 + (i % 5) * 0.25, p: i }));
      let last = performance.now();

      const loop = (t: number) => {
        const dt = Math.min(0.12, (t - last) / 1000); // keep real-time speed even on slow frames
        last = t;
        const s = st.current;

        // keyboard movement (screen directions)
        let kx = 0, ky = 0;
        if (!pausedRef.current) {
          if (s.keys.has("up")) ky -= 1;
          if (s.keys.has("down")) ky += 1;
          if (s.keys.has("left")) kx -= 1;
          if (s.keys.has("right")) kx += 1;
        }
        let moving = false;
        if (kx || ky) {
          s.path = [];
          s.pending = null;
          const len = Math.hypot(kx, ky);
          const vx = (kx / len) * SPEED * dt, vy = (ky / len) * SPEED * dt;
          const tries: P[] = [[s.pos[0] + vx, s.pos[1] + vy], [s.pos[0] + vx, s.pos[1]], [s.pos[0], s.pos[1] + vy]];
          const next = tries.find(free);
          if (next) {
            s.facing = facingOf(next[0] - s.pos[0], next[1] - s.pos[1]);
            s.pos = next;
            moving = true;
          }
        } else if (s.path.length) {
          const [tx, ty] = s.path[0];
          const dx = tx - s.pos[0], dy = ty - s.pos[1];
          const dist = Math.hypot(dx, dy);
          const step = SPEED * dt;
          if (dist > 0.5) s.facing = facingOf(dx, dy);
          if (dist <= step) {
            s.pos = [tx, ty];
            s.path.shift();
          } else {
            s.pos = [s.pos[0] + (dx / dist) * step, s.pos[1] + (dy / dist) * step];
          }
          moving = true;
          if (!s.path.length && s.pending) {
            const it = INTERACTABLES.find((x) => x.id === s.pending)!;
            s.facing = it.face;
            const id = s.pending;
            s.pending = null;
            moving = false;
            setTimeout(() => onInteractRef.current(id), 150);
          }
        }
        s.walking = moving;
        s.walkT = moving ? s.walkT + dt : 0;

        const here = s.walking && s.pending ? null : nearOf(s.pos);
        setNear((n) => (n === (here?.id ?? null) ? n : here?.id ?? null));
        // horizontal camera when the room is wider than the screen
        if (stage.current) {
          const k = scaleRef.current, W = boxW.current, roomW = ROOM.w * k;
          const off = roomW > W ? Math.min(0, Math.max(W - roomW, W / 2 - s.pos[0] * k)) : 0;
          stage.current.style.translate = roomW > W ? `${off - stage.current.offsetLeft}px 0` : "0 0";
        }
        if (prompt.current) {
          const k = prompt.current.dataset.scale ? Number(prompt.current.dataset.scale) : 1;
          prompt.current.style.transform = `translate(${s.pos[0] * k}px, ${(s.pos[1] - SHEET.cellH * SHEET.scale - 6) * k}px)`;
        }

        // ---- draw ----
        ctx.clearRect(0, 0, ROOM.w, ROOM.h);
        ctx.drawImage(room, 0, 0);

        // dust motes in the window light
        if (tod !== "night") {
          ctx.save();
          poly(ctx, BEAM);
          ctx.clip();
          motes.forEach((m) => {
            const x = m.x + Math.sin(t / 2400 + m.p) * 30, y = m.y + Math.sin(t / 3100 + m.p * 2) * 24;
            ctx.fillStyle = `rgba(255,240,200,${0.35 + 0.3 * Math.sin(t / 900 + m.p)})`;
            ctx.fillRect(Math.round(x), Math.round(y), 2 + m.s, 2 + m.s);
          });
          ctx.restore();
        }

        // traveler, then anything standing in front of them
        const frame = s.walking ? WALK[Math.floor(s.walkT * 9) % 4] : 0;
        drawTraveler(ctx, sheet, look, s.facing, frame, s.pos[0], s.pos[1]);
        occluders(s.pos).forEach((o) => {
          ctx.save();
          poly(ctx, o.sil!);
          ctx.clip();
          ctx.drawImage(room, 0, 0);
          ctx.restore();
        });

        // lighting by time of day
        if (tod === "night") {
          ctx.save();
          ctx.globalCompositeOperation = "multiply";
          ctx.fillStyle = "rgba(78,92,170,.62)";
          ctx.fillRect(0, 0, ROOM.w, ROOM.h);
          poly(ctx, WINDOW);
          ctx.fillStyle = "rgba(40,52,120,.75)";
          ctx.fill();
          ctx.restore();
        } else if (tod === "day") {
          ctx.save();
          ctx.globalCompositeOperation = "soft-light";
          ctx.fillStyle = "rgba(200,225,255,.35)";
          ctx.fillRect(0, 0, ROOM.w, ROOM.h);
          ctx.restore();
        }
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const flick = 0.88 + Math.sin(t / 110) * 0.07 + Math.sin(t / 43) * 0.05;
        LIGHTS.forEach((l) => {
          const a = l[tod] * (l.r > 200 ? flick : 0.95 + Math.sin(t / 300 + l.at[0]) * 0.05);
          if (a <= 0) return;
          const g = ctx.createRadialGradient(l.at[0], l.at[1], 0, l.at[0], l.at[1], l.r);
          g.addColorStop(0, `rgba(${l.color},${a})`);
          g.addColorStop(1, `rgba(${l.color},0)`);
          ctx.fillStyle = g;
          ctx.fillRect(l.at[0] - l.r, l.at[1] - l.r, l.r * 2, l.r * 2);
        });
        ctx.restore();

        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    });
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
    };
  }, [look, tod]);

  const goTo = (target: P, pending: InteractId | null = null) => {
    const s = st.current;
    const path = findPath(s.pos, target);
    if (!path) return;
    s.path = path;
    s.pending = pending;
    if (pending && Math.hypot(target[0] - s.pos[0], target[1] - s.pos[1]) < 6) {
      s.path = [];
      s.pending = null;
      s.facing = INTERACTABLES.find((x) => x.id === pending)!.face;
      onInteractRef.current(pending);
    }
  };
  // already close enough? interact right away; otherwise walk there first
  const interact = (id: InteractId) => {
    const s = st.current;
    if (nearOf(s.pos)?.id === id) {
      s.path = [];
      s.pending = null;
      s.facing = INTERACTABLES.find((x) => x.id === id)!.face;
      return onInteractRef.current(id);
    }
    goTo(INTERACTABLES.find((x) => x.id === id)!.stand, id);
  };

  const onClick = (e: React.MouseEvent) => {
    if (pausedRef.current) return;
    const r = canvas.current!.getBoundingClientRect();
    const p: P = [((e.clientX - r.left) / r.width) * ROOM.w, ((e.clientY - r.top) / r.height) * ROOM.h];
    const hit = INTERACTABLES.find((it) => inside(p, it.hit));
    if (hit) return interact(hit.id);
    goTo(p);
  };

  useEffect(() => {
    const map: Record<string, string> = { ArrowUp: "up", w: "up", ArrowDown: "down", s: "down", ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right" };
    const down = (e: KeyboardEvent) => {
      if (pausedRef.current || e.metaKey || e.ctrlKey) return;
      const k = map[e.key] ?? map[e.key.toLowerCase()];
      if (k) {
        e.preventDefault();
        st.current.keys.add(k);
      } else if (e.key === "e" || e.key === "E" || e.key === "Enter") {
        e.preventDefault();
        const it = nearOf(st.current.pos);
        if (it) interact(it.id);
      }
    };
    const up = (e: KeyboardEvent) => {
      const k = map[e.key] ?? map[e.key.toLowerCase()];
      if (k) st.current.keys.delete(k);
    };
    const clear = () => st.current.keys.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, []);

  return (
    <div className="home" ref={box}>
      <motion.div
        ref={stage}
        className="home-stage"
        style={{ width: ROOM.w * scale, height: ROOM.h * scale }}
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: ready ? 1 : 0, scale: ready ? 1 : 0.97 }}
        transition={{ duration: 0.6 }}
      >
        <canvas ref={canvas} width={ROOM.w} height={ROOM.h} style={{ width: ROOM.w * scale, height: ROOM.h * scale }} onClick={onClick} />
        {INTERACTABLES.map((it, i) => (
          <motion.button
            key={it.id}
            className={`home-sign ${near === it.id ? "near" : ""}`}
            style={{ left: it.anchor[0] * scale, top: it.anchor[1] * scale }}
            onClick={() => interact(it.id)}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 + i * 0.08 }}
            title={it.hint}
          >
            <span className="hs-ico">
              <PixelIcon name={it.icon} size={22} />
            </span>
            <span className="hs-label">{it.label}</span>
            {near === it.id && <span className="hs-key">E</span>}
          </motion.button>
        ))}
        <div className="home-prompt-anchor" ref={prompt} data-scale={scale}>
          {near && (
            <motion.button key={near} className="home-prompt" onClick={() => interact(near)} initial={{ opacity: 0, y: 6, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }}>
              <kbd>E</kbd> {INTERACTABLES.find((x) => x.id === near)!.label}
            </motion.button>
          )}
        </div>
      </motion.div>
      <p className="home-hint">Click to walk · arrows or WASD · walk up to a sign and press E</p>
    </div>
  );
}
