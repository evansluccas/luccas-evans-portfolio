import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from "framer-motion";
import { LORE, PLACES, REGIONS, START, VOYAGE, WORLD, placeById, type RegionId } from "./data/world";
import { arc } from "./world/geometry";
import { Panel } from "./ui/Panel";
import { Intro, QuestLog, Reader, Toast, Trophies, type LogMode } from "./ui/Overlays";
import { DenguDialog, Threshold, WelcomeDialog } from "./ui/Threshold";
import { MedievalHud } from "./ui/MedievalHud";
import { CharacterSheet } from "./ui/CharacterSheet";
// EXPERIMENT: walkable pixel-art home (branch experiment/pixel-home)
import { HomeScene } from "./home/HomeScene";
import { CharacterPick } from "./home/CharacterPick";
import type { InteractId, Look } from "./home/scene";
// the old islands map (only reachable with ?map) is loaded on demand, so the study doesn't download it
const GameHud = lazy(() => import("./ui/GameHud").then((m) => ({ default: m.GameHud })));
const RealmMap = lazy(() => import("./world/RealmMap").then((m) => ({ default: m.RealmMap })));
const RealmBackdrop = lazy(() => import("./world/RealmMap").then((m) => ({ default: m.RealmBackdrop })));
import { currentTod, nextTod, todFromHour, todOverride, type Tod } from "./timeOfDay";



const ORDER = [...VOYAGE, ...PLACES.map((p) => p.id).filter((id) => !VOYAGE.includes(id))];
const INDEX = Object.fromEntries(ORDER.map((id, i) => [id, i + 1]));
const STORE = "le-map-visited-v2";
/** The islands map is kept, but only reachable with ?map in the URL. The pixel home is the main experience. */
const LEGACY_MAP = new URLSearchParams(window.location.search).has("map");
const START_REGION = placeById(START).region;

function useViewport() {
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => {
    const r = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", r);
    return () => window.removeEventListener("resize", r);
  }, []);
  return vp;
}

export default function App() {
  const reduced = !!useReducedMotion();
  const { w, h } = useViewport();
  const mobile = w < 760;
  const panelW = mobile ? 0 : Math.min(500, w * 0.42);
  // the map must always cover the visible area: never zoom out past "cover"
  const coverS = (withPanel: boolean) => Math.max((w - (withPanel ? panelW : 0)) / WORLD.w, h / WORLD.h);
  const s0 = coverS(false);
  const sf = mobile ? s0 * 1.25 : Math.min(Math.max(s0 * 1.5, 0.55), 1.05);

  const [phase, setPhase] = useState<"intro" | "pick" | "home" | "map">("intro");
  const [look, setLook] = useState<Look | null>(() => (localStorage.getItem("le-look") as Look | null) ?? null);
  const [current, setCurrent] = useState(START);
  const [target, setTarget] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [visited, setVisited] = useState<Set<string>>(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem(STORE) ?? "[]"));
    } catch {
      return new Set();
    }
  });
  const [log, setLog] = useState<LogMode | null>(null);

  // while the intro is being read, fetch what the next screens need, so the door scene and the room open
  // without a dark pause on slower (mobile, in-app) connections
  useEffect(() => {
    if (LEGACY_MAP) return;
    const t = window.setTimeout(() => {
      [
        "/home/door.webp", "/home/door-inside.webp", "/home/door-frames.webp", "/home/door-light.webp",
        "/home/room.webp", currentTod() === "night" ? "/home/room-night.webp" : "", "/home/traveler-a.webp", "/home/traveler-b.webp",
        "/home/fire.webp", "/home/fire-base.webp", "/home/fire-front.webp", "/home/candles.webp", "/home/dengu.webp",
      ].filter(Boolean).forEach((src) => {
        const img = new Image();
        img.decoding = "async";
        img.src = src;
      });
    }, 400);
    return () => clearTimeout(t);
  }, []);
  const [trophies, setTrophies] = useState(false);
  const [reading, setReading] = useState<string | null>(null);
  const [narrator, setNarrator] = useState(false);
  const [complete, setComplete] = useState(false);
  const [lore, setLore] = useState<RegionId | null>(null);
  const [sheet, setSheet] = useState(false);
  const [tod, setTod] = useState<Tod>(currentTod);
  const todManual = useRef(!!todOverride());

  // follow the visitor's clock (unless they picked a time themselves)
  useEffect(() => {
    const t = window.setInterval(() => {
      if (!todManual.current) setTod(todFromHour(new Date().getHours()));
    }, 5 * 60 * 1000);
    return () => clearInterval(t);
  }, []);
  const loreTimer = useRef<number>(0);

  useEffect(() => localStorage.setItem(STORE, JSON.stringify([...visited])), [visited]);

  const start = placeById(START);
  const camX = useMotionValue(w / 2 - (WORLD.w / 2) * s0);
  const camY = useMotionValue(h / 2 - (WORLD.h / 2) * s0);
  const camS = useMotionValue(s0);
  const avX = useMotionValue(start.x);
  const avY = useMotionValue(start.y);
  const traveling = useRef(false);

  /** Keep the camera inside the world: no empty space past the map's edges. */
  const bound = useCallback(
    (x: number, y: number, s: number, withPanel: boolean) => {
      const vw = w - (withPanel ? panelW : 0);
      const clampAxis = (v: number, view: number, size: number) =>
        size <= view ? (view - size) / 2 : Math.min(0, Math.max(view - size, v));
      return { x: clampAxis(x, vw, WORLD.w * s), y: clampAxis(y, h, WORLD.h * s) };
    },
    [w, h, panelW],
  );

  const frame = useCallback(
    (wx: number, wy: number, s: number, withPanel: boolean) => {
      const fx = withPanel && !mobile ? (w - panelW) / 2 : w / 2;
      const fy = withPanel && mobile ? h * 0.2 : h / 2;
      return bound(fx - wx * s, fy - wy * s, s, withPanel);
    },
    [w, h, mobile, panelW, bound],
  );

  const flyCam = useCallback(
    (x: number, y: number, s: number, duration = 1.1) => {
      const opts = reduced ? { duration: 0 } : { duration, ease: [0.65, 0, 0.35, 1] as const };
      animate(camX, x, opts);
      animate(camY, y, opts);
      animate(camS, s, opts);
    },
    [camX, camY, camS, reduced],
  );

  const overview = useCallback(() => {
    setOpen(null);
    flyCam(w / 2 - (WORLD.w / 2) * s0, h / 2 - (WORLD.h / 2) * s0, s0);
  }, [flyCam, w, h, s0]);

  const arrive = useCallback(
    (id: string) => {
      const p = placeById(id);
      const firstTimeHere = ![...visited].some((v) => placeById(v).region === p.region);
      if (firstTimeHere && p.region !== START_REGION) {
        clearTimeout(loreTimer.current);
        setLore(p.region);
        loreTimer.current = window.setTimeout(() => setLore(null), 6500);
      }
      setCurrent(id);
      setTarget(null);
      setVisited((v) => new Set(v).add(id));
      // the Guild Hall opens the full-screen character sheet instead of the side panel
      const sheetPlace = p.kind === "guild";
      setOpen(sheetPlace ? null : id);
      if (sheetPlace) setSheet(true);
      const f = frame(p.x, p.y, sf, !sheetPlace);
      flyCam(f.x, f.y, sf, 0.8);
    },
    [frame, flyCam, sf, visited],
  );

  const travel = useCallback(
    (id: string) => {
      if (traveling.current) return;
      setLog(null);
      setReading(null);
      setNarrator(false);
      setSheet(false);
      if (id === current) return arrive(id);
      const a = placeById(current), b = placeById(id);
      const path = arc([a.x, a.y], [b.x, b.y], a.region !== b.region ? 0.18 : 0.12);
      setOpen(null);
      setTarget(id);
      if (reduced) {
        avX.set(b.x);
        avY.set(b.y);
        return arrive(id);
      }
      traveling.current = true;
      const far = Math.min(1, path.len / 1300);
      const sLow = Math.max(s0 * 1.02, sf * 0.55);
      [camX, camY, camS].forEach((m) => m.stop());
      const fromS = camS.get(), fromX = camX.get(), fromY = camY.get();
      animate(0, 1, {
        duration: Math.min(2.6, Math.max(1, path.len / 650)),
        ease: [0.6, 0, 0.3, 1],
        onUpdate: (t) => {
          const [x, y] = path.at(t);
          avX.set(x);
          avY.set(y);
          // ease the camera onto the traveller, pulling back on long voyages
          const k = Math.min(1, t * 3);
          const s = fromS + (sf - fromS) * t - (sf - sLow) * Math.sin(Math.PI * t) * far;
          const f = frame(x, y, s, false);
          const c = bound(fromX + (f.x - fromX) * k, fromY + (f.y - fromY) * k, s, false);
          camS.set(s);
          camX.set(c.x);
          camY.set(c.y);
        },
        onComplete: () => {
          traveling.current = false;
          arrive(id);
        },
      });
    },
    [current, arrive, reduced, avX, avY, camX, camY, camS, frame, bound, s0, sf],
  );

  const begin = useCallback((quiet = false) => {
    setPhase("map");
    setVisited((v) => new Set(v).add(START));
    const f = frame(start.x, start.y, sf, false);
    flyCam(f.x, f.y, sf, 2.2);
    if (!quiet) setTimeout(() => setNarrator(true), reduced ? 0 : 1900);
  }, [frame, flyCam, sf, start, reduced]);

  // completion
  useEffect(() => {
    if (visited.size === PLACES.length && phase === "map" && !localStorage.getItem(STORE + "-done")) {
      localStorage.setItem(STORE + "-done", "1");
      setTimeout(() => setComplete(true), 1200);
      setTimeout(() => setComplete(false), 9000);
    }
  }, [visited, phase]);

  // keyboard
  useEffect(() => {
    if (phase !== "map" && phase !== "home") return;
    const k = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || (e.target as HTMLElement).tagName === "INPUT") return;
      if (sheet) return; // the character sheet handles its own keys
      if (e.key.toLowerCase() === "c") return setSheet(true);
      if (phase === "home") {
        // in the home, movement keys belong to the traveler; only panels/overlays are handled here
        if (e.key === "Escape") setOpen(null);
        else if (e.key.toLowerCase() === "l") setLog((v) => (v ? null : "voyage"));
        return;
      }
      if (e.key.toLowerCase() === "h" && look) {
        setOpen(null);
        return setPhase("home");
      }
      if (e.key === "Escape") {
        if (open) setOpen(null);
        setNarrator(false);
      } else if (e.key.toLowerCase() === "l") setLog((v) => (v ? null : "voyage"));
      else if (e.key === "0") overview();
      else if (/^[1-9]$/.test(e.key)) {
        const id = ORDER[Number(e.key) - 1];
        if (id) travel(id);
      } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        const i = VOYAGE.indexOf(current);
        const j = e.key === "ArrowRight" ? i + 1 : i - 1;
        if (i >= 0 && VOYAGE[j]) travel(VOYAGE[j]);
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [phase, open, current, travel, overview, sheet, look]);

  // keep framing sane on resize
  useEffect(() => {
    if (phase !== "map" || traveling.current) return;
    const p = placeById(current);
    const f = frame(p.x, p.y, sf, !!open);
    camX.set(f.x);
    camY.set(f.y);
    camS.set(sf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, h]);

  // closing the panel widens the visible area: pull the camera back inside the map
  // (opening is handled by arrive(), which frames the place with the panel in mind)
  useEffect(() => {
    if (phase !== "map" || traveling.current || open) return;
    const s = Math.max(camS.get(), coverS(false));
    const c = bound(camX.get(), camY.get(), s, false);
    if (c.x !== camX.get() || c.y !== camY.get() || s !== camS.get()) flyCam(c.x, c.y, s, 0.45);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // drag to pan, wheel to zoom
  const drag = useRef<{ x: number; y: number; cx: number; cy: number; moved: boolean; id: number } | null>(null);
  const suppressClick = useRef(false);
  const clampS = (s: number) => Math.min(Math.max(s, coverS(!!open)), Math.max(s0 * 3.2, 1.6));
  const onPointerDown = (e: React.PointerEvent) => {
    if (phase !== "map" || traveling.current) return;
    [camX, camY, camS].forEach((m) => m.stop());
    drag.current = { x: e.clientX, y: e.clientY, cx: camX.get(), cy: camY.get(), moved: false, id: e.pointerId };
    suppressClick.current = false;
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) > 6) {
      d.moved = true;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    if (d.moved) {
      const c = bound(d.cx + dx, d.cy + dy, camS.get(), !!open);
      camX.set(c.x);
      camY.set(c.y);
    }
  };
  const onPointerUp = () => {
    if (drag.current?.moved) suppressClick.current = true;
    drag.current = null;
  };
  const onWheel = (e: React.WheelEvent) => {
    if (phase !== "map" || traveling.current) return;
    const s = camS.get();
    const ns = clampS(s * Math.exp(-e.deltaY * 0.0015));
    const r = ns / s;
    const c = bound(e.clientX - (e.clientX - camX.get()) * r, e.clientY - (e.clientY - camY.get()) * r, ns, !!open);
    camX.set(c.x);
    camY.set(c.y);
    camS.set(ns);
  };

  const select = (id: string) => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    travel(id);
  };

  const discovered = useMemo(() => {
    const s = new Set<RegionId>();
    visited.forEach((id) => s.add(placeById(id).region));
    if (target) s.add(placeById(target).region);
    if (phase === "map") s.add(start.region);
    return s;
  }, [visited, target, phase, start.region]);

  const openPlace = open ? placeById(open) : null;

  // EXPERIMENT: from the home, travelling means stepping out onto the map first
  const travelRef = useRef(travel);
  travelRef.current = travel;
  // in the home, "travelling" to a chapter simply opens it
  const goTravel = (id: string) => {
    if (phase === "map") return travel(id);
    setLog(null);
    setSheet(false);
    setTrophies(false);
    setOpen(id);
  };
  const interactHome = (id: InteractId) => {
    if (id === "bookshelf") setLog("chronicles");
    else if (id === "painting") setLog("voyage");
    else if (id === "mirror") setSheet(true);
    else if (id === "armchair") setOpen("camp");
    else if (id === "desk") setOpen("guild");
    else if (id === "door") setOpen("lighthouse");
    else if (id === "trophies") setTrophies(true);
  };

  // opening a chapter counts as reading it
  useEffect(() => {
    if (open && phase === "home") setVisited((v) => (v.has(open) ? v : new Set(v).add(open)));
  }, [open, phase]);
  const chaptersRead = VOYAGE.filter((id) => visited.has(id)).length;

  // entering the home: cross the threshold, then the host greets the traveler
  const [entering, setEntering] = useState(false);
  const [welcome, setWelcome] = useState(false);
  useEffect(() => {
    if (phase !== "home") return;
    if (!reduced) setEntering(true);
    else setWelcome(true);
  }, [phase, reduced]);
  const entered = () => {
    setEntering(false);
    window.setTimeout(() => setWelcome(true), 700);
  };
  const dismissWelcome = () => {
    setWelcome(false);
  };
  // Dengu, the dog: each hello gets a line from the host
  const [dengu, setDengu] = useState(0); // how many times he's been greeted
  const [denguOpen, setDenguOpen] = useState(false);
  const greetDengu = () => {
    setWelcome(false);
    setDengu((n) => n + 1);
    // let the hearts float up first, then the host says something about him
    window.setTimeout(() => setDenguOpen(true), 900);
  };
  useEffect(() => {
    if (welcome && (open || log || sheet || trophies)) dismissWelcome();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [welcome, open, log, sheet, trophies]);

  return (
    <div className={`app phase-${phase} style-realm tod-${tod} ${phase === "map" ? "" : "theme-medieval"} ${openPlace ? "has-panel" : ""}`}>
      {phase === "map" && (
      <Suspense fallback={null}>
      <RealmBackdrop camX={camX} camY={camY} />
      <div
        className="viewport"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={onWheel}
      >
        <motion.div className="camera" style={{ x: camX, y: camY, scale: camS }}>
          <RealmMap
            visited={visited}
            current={current}
            target={target}
            discovered={discovered}
            avatarX={avX}
            avatarY={avY}
            onSelect={select}
            index={INDEX}
          />
        </motion.div>
      </div>
      <div className="realm-tint" aria-hidden />
      </Suspense>
      )}
      <div className="grain" aria-hidden />
      <div className="vignette" aria-hidden />

      <AnimatePresence>
        {phase === "intro" && (
          <Intro
            key="intro"
            reduced={reduced}
            onStart={() => (LEGACY_MAP ? begin() : setPhase(look ? "home" : "pick"))}
            onLog={() => {
              setPhase(look ? "home" : "pick");
              setLog("voyage");
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {phase === "pick" && (
          <CharacterPick
            key="pick"
            onPick={(l) => {
              setLook(l);
              localStorage.setItem("le-look", l);
              setPhase("home");
            }}
          />
        )}
      </AnimatePresence>

      {phase === "home" && look && (
        <HomeScene
          look={look}
          tod={tod}
          paused={!!(openPlace || log || sheet || reading || trophies || entering || welcome || denguOpen)}
          onInteract={interactHome}
          onGreetDog={greetDengu}
          overlay={<MedievalHud part="frame"
          read={chaptersRead}
          total={VOYAGE.length}
          reduced={reduced}
          tod={tod}
          onCycleTod={() => {
            todManual.current = true;
            setTod(nextTod);
          }}
          onHero={() => setSheet(true)}
          onVoyage={() => setLog("voyage")}
          onChronicles={() => setLog("chronicles")}
          onTrophies={() => setTrophies(true)}
          onContact={() => setOpen("lighthouse")}
        />}
        />
      )}

      <AnimatePresence>{phase === "home" && entering && <Threshold key="threshold" onDone={entered} />}</AnimatePresence>

      {phase === "home" && <MedievalHud part="menu"
          read={chaptersRead}
          total={VOYAGE.length}
          reduced={reduced}
          tod={tod}
          onCycleTod={() => {
            todManual.current = true;
            setTod(nextTod);
          }}
          onHero={() => setSheet(true)}
          onVoyage={() => setLog("voyage")}
          onChronicles={() => setLog("chronicles")}
          onTrophies={() => setTrophies(true)}
          onContact={() => setOpen("lighthouse")}
        />}

      {phase === "map" && (
        <Suspense fallback={null}>
          <GameHud
            onHome={() => {
              setOpen(null);
              setPhase("home");
            }}
            visited={visited.size}
            total={PLACES.length}
            reduced={reduced}
            onLog={() => setLog("voyage")}
            onRecenter={overview}
            onCharacter={() => setSheet(true)}
            onContact={() => travel("lighthouse")}
            tod={tod}
            onCycleTod={() => {
              todManual.current = true;
              setTod(nextTod);
            }}
          />
        </Suspense>
      )}

      <AnimatePresence>
        {denguOpen && !openPlace && (
          <DenguDialog
            key={"dengu-" + dengu}
            count={dengu}
            reduced={reduced}
            onMemories={() => {
              setDenguOpen(false);
              setOpen("camp");
            }}
            onClose={() => setDenguOpen(false)}
          />
        )}
        {welcome && !openPlace && (
          <WelcomeDialog
            key="welcome"
            tod={tod}
            reduced={reduced}
            onVoyage={() => {
              dismissWelcome();
              setLog("voyage");
            }}
            onClose={dismissWelcome}
          />
        )}
        {narrator && !openPlace && (
          <Toast key="narrator">
            <p className="narr-kicker">Terra Brasilis · {LORE.brasilis.when.split("·")[1]}</p>
            <p>
              Every landmark on this map is a chapter of my career, from a university in Rio to a growth lab in California.{" "}
              <b>Click one to travel there</b>, or follow the golden route from the prologue. Drag to look around.
            </p>
            <div className="narr-actions">
              <button className="start small" onClick={() => travel(START)}>
                Start at the prologue
              </button>
              <button className="ghost" onClick={() => setNarrator(false)}>
                I'll wander
              </button>
            </div>
          </Toast>
        )}
        {lore && (
          <Toast key={"lore-" + lore}>
            <p className="narr-kicker">New land discovered</p>
            <p className="lore-title">{REGIONS.find((r) => r.id === lore)!.name}</p>
            <p className="lore-when">{LORE[lore].when}</p>
            <p style={{ marginBottom: 0 }}>{LORE[lore].text}</p>
          </Toast>
        )}
        {complete && (
          <Toast key="done">
            <p className="narr-kicker">Map complete · {PLACES.length}/{PLACES.length}</p>
            <p>
              You've seen the whole map. The lighthouse is lit, so <b>let's build together.</b>
            </p>
            <div className="narr-actions">
              <button className="start small" onClick={() => travel("lighthouse")}>
                Go to the Lighthouse
              </button>
            </div>
          </Toast>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {openPlace && (
          <Panel
            key="panel"
            place={openPlace}
            onClose={() => setOpen(null)}
            onTravel={goTravel}
            onRead={setReading}
            visitedCount={visited.size}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {log && <QuestLog key={"log-" + log} mode={log} visited={visited} onClose={() => setLog(null)} onTravel={goTravel} onRead={setReading} />}
        {trophies && <Trophies key="trophies" onClose={() => setTrophies(false)} onTravel={goTravel} />}
        {reading && <Reader key="reader" slug={reading} onClose={() => setReading(null)} />}
        {sheet && <CharacterSheet key="sheet" onClose={() => setSheet(false)} onTravel={goTravel} />}
      </AnimatePresence>
    </div>
  );
}
