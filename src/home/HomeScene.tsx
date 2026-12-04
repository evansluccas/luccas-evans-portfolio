/**
 * EXPERIMENT: a walkable 2.5D pixel-art home (branch experiment/pixel-home).
 * Click anywhere to walk (or use arrows / WASD); walk up to a sign to open that part of the portfolio.
 */
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import type { Tod } from "../timeOfDay";

/** the study with the window's sunbeams painted out (scripts/make-room-night.py) */
const ROOM_NIGHT = "/home/room-night.webp";
import { PixelIcon } from "../ui/PixelIcon";
import {
  BEAM, INTERACTABLES, LIGHTS, MIRROR, MIRRORED, ROOM, SEATS, SEAT_OF, SPAWN, SHEET, WINDOW, drawTraveler, facingOf, findPath, inside, nearOf, walkFree,
  drawSitting, occluders, sheetSrc, sitSrc, type Facing, type InteractId, type Look, type P,
} from "./scene";
import { DOG, dogHit, drawDog, greetDog, newDog, updateDog } from "./dengu";
import { CANDLES, HEARTH, createSparks, drawCandles, drawHearth } from "./hearth";

type Props = {
  look: Look;
  tod: Tod;
  paused: boolean;
  onInteract: (id: InteractId) => void;
  /** the traveler said hi to Dengu, the dog */
  onGreetDog?: () => void;
  /** HUD drawn inside the room's frame on desktop (fixed to the screen on phones, where the camera moves). */
  overlay?: React.ReactNode;
};

const SPEED = 230; // px per second (image space)
const SIT_TIME = 0.45; // seconds to sit down / stand up

type SeatState = { key: keyof typeof SEATS; id: InteractId; phase: "in" | "sat" | "out"; t: number; from: P; seenPaused: boolean };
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

type Near = InteractId | "dengu";

export function HomeScene({ look, tod, paused, onInteract, onGreetDog, overlay }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const prompt = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.9);
  const [narrow, setNarrow] = useState(false);
  /** the room drawn small on a wide screen (a short laptop window, a phone on its side): HUD at the screen edges, compact when space is tight */
  const [short, setShort] = useState<false | "edge" | "tight">(false);
  const [near, setNear] = useState<Near | null>(null);
  const nearRef = useRef<Near | null>(null);
  const greetRef = useRef(onGreetDog);
  greetRef.current = onGreetDog;
  const [ready, setReady] = useState(false);
  const st = useRef({
    pos: [...SPAWN] as P,
    path: [] as P[],
    facing: "dr" as Facing,
    walking: false,
    walkT: 0,
    pending: null as InteractId | null,
    keys: new Set<string>(),
    seat: null as SeatState | null,
    fade: 1,
    queued: null as InteractId | null, // clicked while getting up: run once standing
    dog: newDog(),
    pendingDog: false, // walking over to say hi to Dengu
  });
  // dev only: inspect / drive the scene from the console
  if (import.meta.env.DEV) (window as unknown as { __home: typeof st.current }).__home = st.current;
  const onInteractRef = useRef(onInteract);
  onInteractRef.current = onInteract;
  /** Run an interaction: objects with a seat make the traveler sit down first. */
  const trigger = (id: InteractId) => {
    const s = st.current;
    const key = SEAT_OF[id];
    // the mirror: a beat to look at the reflection before the character sheet opens
    if (id === "mirror") return void setTimeout(() => onInteractRef.current(id), 900);
    if (!key) return onInteractRef.current(id);
    s.path = [];
    s.pending = null;
    s.seat = { key, id, phase: "in", t: 0, from: [...s.pos] as P, seenPaused: false };
    setTimeout(() => onInteractRef.current(id), SIT_TIME * 1000 + 80);
  };
  const triggerRef = useRef(trigger);
  triggerRef.current = trigger;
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
      // below ~0.8 the HUD inside the frame starts covering the signs: move it to the screen edges and give the room
      // the space between them, at full size when ~300px per side is free, otherwise in a compact form (~180px)
      const fit = Math.min(width / ROOM.w, (height - 40) / ROOM.h, 1.25);
      const edge = !narrow && fit < 0.8;
      const roomy = Math.min((width - 600) / ROOM.w, (height - 12) / ROOM.h);
      const tight = edge && roomy < fit * 0.95;
      const scaleNow = narrow ? Math.min((height * 0.62) / ROOM.h, 0.7) : !edge ? fit : tight ? Math.min((width - 360) / ROOM.w, (height - 12) / ROOM.h) : roomy;
      setNarrow(narrow);
      setShort(edge ? (tight ? "tight" : "edge") : false);
      setScale(scaleNow);
    });
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);

  // the side menu lives outside this component, so the HUD mode is set on the page for the CSS to follow
  useEffect(() => {
    const root = document.documentElement;
    if (short) root.dataset.hud = short;
    else delete root.dataset.hud;
    return () => void delete root.dataset.hud;
  }, [short]);

  // render loop
  useEffect(() => {
    let raf = 0, alive = true;
    const ctx = canvas.current!.getContext("2d")!;
    Promise.all([
      loadImg(tod === "night" ? ROOM_NIGHT : ROOM.src), loadImg(sheetSrc(look)), loadImg(sitSrc(look)), loadImg(DOG.src),
      loadImg(HEARTH.fire), loadImg(HEARTH.base), loadImg(HEARTH.front), loadImg(CANDLES.src),
    ]).then(([room, sheet, sitSheet, dogImg, fire, fireBase, fireFront, candles]) => {
      if (!alive) return;
      setReady(true);
      const motes = Array.from({ length: 26 }, (_, i) => ({ x: 600 + ((i * 97) % 380), y: 200 + ((i * 53) % 420), s: 0.4 + (i % 5) * 0.25, p: i }));
      let last = performance.now();
      const sparks = createSparks();
      // the room as it looks this frame (candles and fire alive); furniture redrawn in front of a walker comes from
      // here too, so a candle on the side table or the chest keeps burning when someone passes behind it
      const live = document.createElement("canvas");
      live.width = ROOM.w;
      live.height = ROOM.h;
      const lctx = live.getContext("2d")!;

      const loop = (t: number) => {
        const dt = Math.min(0.12, (t - last) / 1000); // keep real-time speed even on slow frames
        last = t;
        const s = st.current;

        // sitting down / sitting / standing up
        const seat = s.seat;
        if (seat) {
          const cfg = SEATS[seat.key];
          const stand = INTERACTABLES.find((x) => x.id === seat.id)!.stand;
          if (pausedRef.current) seat.seenPaused = true;
          if (seat.phase === "in") {
            seat.t = Math.min(1, seat.t + dt / SIT_TIME);
            if (seat.key === "desk") s.fade = Math.abs(1 - seat.t * 2);
            else s.pos = [seat.from[0] + (cfg.at[0] - seat.from[0]) * seat.t, seat.from[1] + (cfg.at[1] - seat.from[1]) * seat.t];
            if (seat.t >= 1) Object.assign(seat, { phase: "sat", t: 0 }), (s.pos = [...cfg.at] as P), (s.fade = 1);
          } else if (seat.phase === "sat") {
            seat.t += dt;
            const leave = (seat.seenPaused && !pausedRef.current) || (!seat.seenPaused && seat.t > 2) || s.keys.size > 0;
            if (leave) Object.assign(seat, { phase: "out", t: 0, from: [...cfg.at] as P });
          } else {
            seat.t = Math.min(1, seat.t + dt / SIT_TIME);
            if (seat.key === "desk") {
              s.fade = Math.abs(1 - seat.t * 2);
              if (seat.t >= 0.5) s.pos = [...stand] as P;
            } else s.pos = [seat.from[0] + (stand[0] - seat.from[0]) * seat.t, seat.from[1] + (stand[1] - seat.from[1]) * seat.t];
            if (seat.t >= 1) {
              s.seat = null;
              s.pos = [...stand] as P;
              s.fade = 1;
              if (s.queued) {
                const q = s.queued;
                s.queued = null;
                setTimeout(() => interactRef.current(q), 0);
              }
            }
          }
        }

        // keyboard movement (screen directions)
        let kx = 0, ky = 0;
        if (!pausedRef.current && !s.seat) {
          if (s.keys.has("up")) ky -= 1;
          if (s.keys.has("down")) ky += 1;
          if (s.keys.has("left")) kx -= 1;
          if (s.keys.has("right")) kx += 1;
        }
        let moving = false;
        if (kx || ky) {
          s.path = [];
          s.pending = null;
          s.pendingDog = false;
          const len = Math.hypot(kx, ky);
          const vx = (kx / len) * SPEED * dt, vy = (ky / len) * SPEED * dt;
          // blocked straight ahead? slide along the obstacle: try the step turned 30° and 60° either way (diagonal
          // edges like the floor's rim or the crates), then each axis alone, so walking never snags on a slanted edge
          const turn = (a: number, k: number): P => {
            const c = Math.cos(a), sn = Math.sin(a);
            return [s.pos[0] + (vx * c - vy * sn) * k, s.pos[1] + (vx * sn + vy * c) * k];
          };
          const R = Math.PI / 6;
          const tries: P[] = [
            [s.pos[0] + vx, s.pos[1] + vy],
            turn(R, 0.9), turn(-R, 0.9), turn(2 * R, 0.6), turn(-2 * R, 0.6),
            [s.pos[0] + vx, s.pos[1]], [s.pos[0], s.pos[1] + vy],
          ];
          const next = tries.find((q) => (q[0] !== s.pos[0] || q[1] !== s.pos[1]) && walkFree(q));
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
          if (!s.path.length && s.pendingDog) {
            s.pendingDog = false;
            moving = false;
            setTimeout(() => sayHiRef.current(), 0);
          }
          if (!s.path.length && s.pending) {
            const it = INTERACTABLES.find((x) => x.id === s.pending)!;
            s.facing = it.face;
            const id = s.pending;
            s.pending = null;
            moving = false;
            setTimeout(() => triggerRef.current(id), 150);
          }
        }
        if (s.seat && s.seat.phase !== "sat") {
          moving = s.seat.key !== "desk";
          const to = s.seat.phase === "in" ? SEATS[s.seat.key].at : INTERACTABLES.find((x) => x.id === s.seat!.id)!.stand;
          if (moving) s.facing = facingOf(to[0] - s.pos[0], to[1] - s.pos[1]);
        }
        if (s.seat?.phase === "sat") s.facing = SEATS[s.seat.key].facing;
        s.walking = moving;
        s.walkT = moving ? s.walkT + dt : 0;

        // Dengu wanders on his own; he's the closest thing to greet when he's right there
        updateDog(s.dog, dt, s.pos);
        const busy = (s.walking && (s.pending || s.pendingDog)) || s.seat;
        const dogClose = Math.hypot(s.dog.pos[0] - s.pos[0], s.dog.pos[1] - s.pos[1]) < 78;
        const here: Near | null = busy ? null : dogClose ? "dengu" : nearOf(s.pos)?.id ?? null;
        nearRef.current = here;
        setNear((n) => (n === here ? n : here));
        // horizontal camera when the room is wider than the screen
        if (stage.current) {
          const k = scaleRef.current, W = boxW.current, roomW = ROOM.w * k;
          const off = roomW > W ? Math.min(0, Math.max(W - roomW, W / 2 - s.pos[0] * k)) : 0;
          stage.current.style.translate = roomW > W ? `${off - stage.current.offsetLeft}px 0` : "0 0";
        }
        if (prompt.current) {
          const k = prompt.current.dataset.scale ? Number(prompt.current.dataset.scale) : 1;
          // beside the traveler's head, so it never hides what they are looking at
          prompt.current.style.transform = `translate(${(s.pos[0] + 44) * k}px, ${(s.pos[1] - SHEET.cellH * SHEET.scale * 0.72) * k}px)`;
        }

        // ---- draw ----
        // the living room: candles and the fireplace burn over the painted ones (behind everything else)
        lctx.drawImage(room, 0, 0);
        drawCandles(lctx, candles, t);
        drawHearth(lctx, { fire, base: fireBase, front: fireFront }, t, dt, sparks);
        ctx.clearRect(0, 0, ROOM.w, ROOM.h);
        ctx.drawImage(live, 0, 0);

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

        const frame = s.walking ? WALK[Math.floor(s.walkT * 9) % 4] : 0;
        const redraw = (shape: P[]) => {
          ctx.save();
          poly(ctx, shape);
          ctx.clip();
          ctx.drawImage(live, 0, 0);
          ctx.restore();
        };

        // reflection in the mirror (fades in as the traveler gets close)
        const md = Math.hypot(s.pos[0] - MIRROR.stand[0], s.pos[1] - MIRROR.stand[1]);
        if (md < 260 && !s.seat) {
          ctx.save();
          poly(ctx, MIRROR.glass);
          ctx.clip();
          ctx.globalAlpha = Math.min(1, (260 - md) / 120) * 0.8;
          const rx = MIRROR.center[0] + (s.pos[0] - MIRROR.stand[0]) * 0.22;
          const ry = MIRROR.center[1] - 14 + (s.pos[1] - MIRROR.stand[1]) * 0.12;
          drawTraveler(ctx, sheet, look, MIRRORED[s.facing], frame, rx, ry, 0.62, false);
          ctx.globalAlpha = 0.28;
          ctx.fillStyle = "rgb(175,212,236)";
          ctx.fillRect(0, 0, ROOM.w, ROOM.h);
          ctx.restore();
        }

        const drawPerson = () => {
          if (s.seat?.phase === "sat") {
            // seated pose (typing at the desk / reading in the armchair), then the furniture in front
            const cfg = SEATS[s.seat.key];
            const breath = Math.round(Math.sin(t / 650) * 1);
            drawSitting(ctx, sitSheet, look, cfg.row, Math.floor(s.seat.t / cfg.period) % 2, cfg.at[0], cfg.at[1] + breath, cfg.flip);
            cfg.cover.forEach(redraw);
          } else {
            // traveler, then anything standing in front of them
            ctx.save();
            ctx.globalAlpha = s.fade;
            drawTraveler(ctx, sheet, look, s.facing, frame, s.pos[0], s.pos[1]);
            ctx.restore();
            if (!(s.seat && s.seat.key === "desk")) occluders(s.pos).forEach((o) => redraw(o.sil!));
          }
        };
        const drawDengu = () => {
          drawDog(ctx, dogImg, s.dog);
          occluders(s.dog.pos).forEach((o) => redraw(o.sil!));
        };
        // whoever stands further back is drawn first
        const personY = s.seat?.phase === "sat" ? SEATS[s.seat.key].at[1] : s.pos[1];
        if (s.dog.pos[1] < personY) {
          drawDengu();
          drawPerson();
        } else {
          drawPerson();
          drawDengu();
        }

        // lighting by time of day
        if (tod === "night") {
          ctx.save();
          ctx.globalCompositeOperation = "multiply";
          ctx.fillStyle = "rgba(78,92,170,.62)";
          ctx.fillRect(0, 0, ROOM.w, ROOM.h);
          poly(ctx, WINDOW);
          ctx.fillStyle = "rgba(40,52,120,.75)";
          ctx.fill();
          // the mirror reflects the dark window, not the daylit one painted in it
          poly(ctx, MIRROR.glass);
          ctx.fillStyle = "rgba(60,72,140,.7)";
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
    s.pendingDog = false;
    const path = findPath(s.pos, target);
    if (!path) return;
    s.path = path;
    s.pending = pending;
    if (pending && Math.hypot(target[0] - s.pos[0], target[1] - s.pos[1]) < 6) {
      s.path = [];
      s.pending = null;
      s.facing = INTERACTABLES.find((x) => x.id === pending)!.face;
      trigger(pending);
    }
  };
  // Dengu: say hi if he's right there, otherwise walk over to him first
  const sayHi = () => {
    const s = st.current;
    greetDog(s.dog, s.pos);
    s.facing = facingOf(s.dog.pos[0] - s.pos[0], s.dog.pos[1] - s.pos[1]);
    greetRef.current?.();
  };
  const sayHiRef = useRef(sayHi);
  sayHiRef.current = sayHi;
  const visitDog = () => {
    const s = st.current;
    if (s.seat) return;
    const d = s.dog;
    if (Math.hypot(d.pos[0] - s.pos[0], d.pos[1] - s.pos[1]) < 90) return sayHi();
    const side = s.pos[0] < d.pos[0] ? -1 : 1;
    const spot = ([[side * 50, 10], [-side * 50, 10], [0, 36]] as P[]).map(([dx, dy]) => [d.pos[0] + dx, d.pos[1] + dy] as P).find(walkFree);
    if (!spot) return;
    goTo(spot);
    if (s.path.length) s.pendingDog = true;
  };

  // already close enough? interact right away; otherwise walk there first
  const interact = (id: Near) => {
    if (id === "dengu") return visitDog();
    const s = st.current;
    if (s.seat) {
      if (s.seat.phase === "out") s.queued = id;
      return;
    }
    if (nearOf(s.pos)?.id === id) {
      s.path = [];
      s.pending = null;
      s.facing = INTERACTABLES.find((x) => x.id === id)!.face;
      return trigger(id);
    }
    goTo(INTERACTABLES.find((x) => x.id === id)!.stand, id);
  };

  const interactRef = useRef(interact);
  interactRef.current = interact;

  const onClick = (e: React.MouseEvent) => {
    if (pausedRef.current || st.current.seat) return;
    const r = canvas.current!.getBoundingClientRect();
    const p: P = [((e.clientX - r.left) / r.width) * ROOM.w, ((e.clientY - r.top) / r.height) * ROOM.h];
    if (dogHit(st.current.dog, p)) return visitDog();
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
        const it = nearRef.current;
        if (it) interact(it);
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
              <kbd>E</kbd> {near === "dengu" ? "Say hi to Dengu" : INTERACTABLES.find((x) => x.id === near)!.label}
            </motion.button>
          )}
        </div>
        {!narrow && !short && <div className="home-frame-hud">{overlay}</div>}
      </motion.div>
      {(narrow || short) && overlay}
      <p className="home-hint">Click to walk · arrows or WASD · walk up to a sign and press E</p>
    </div>
  );
}
