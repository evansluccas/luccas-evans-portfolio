import { useEffect, useRef, useState } from "react";
import { animate, motion } from "framer-motion";
import { ABILITIES, CONTACT, EQUIPMENT, LANGUAGES, LIFETIME, TITLES, UNLOCKS, placeById, type Slot } from "../data/world";

type Inspect = { type: "ability"; i: number } | { type: "item"; i: number };

const ICONS: Record<string, string> = { Sparkles: "✧", Code2: "⌘", Target: "◎", Award: "✶", Zap: "ϟ", Briefcase: "⚑", Lightbulb: "◐" };
const LEFT: Slot[] = ["head", "amulet", "chest", "cloak", "boots"];
const RIGHT: Slot[] = ["main", "off", "ring", "trinket", "tome"];

export function CharacterSheet({ onClose, onTravel }: { onClose: () => void; onTravel: (id: string) => void }) {
  const [inspect, setInspect] = useState<Inspect>({ type: "ability", i: 0 });
  const [cast, setCast] = useState(0);

  const pickAbility = (i: number) => {
    setInspect({ type: "ability", i });
    setCast((c) => c + 1);
  };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key.toLowerCase() === "c") {
        e.stopImmediatePropagation();
        onClose();
      } else if (/^[1-9]$/.test(e.key) && Number(e.key) <= ABILITIES.length) {
        e.stopImmediatePropagation();
        pickAbility(Number(e.key) - 1);
      }
    };
    window.addEventListener("keydown", k, true);
    return () => window.removeEventListener("keydown", k, true);
  }, [onClose]);

  const item = (slot: Slot) => EQUIPMENT.findIndex((e) => e.slot === slot);

  return (
    <motion.div className="sheet-wrap" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.25 } }}>
      <motion.div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Character sheet"
        initial={{ scale: 0.94, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 200, damping: 24 }}
      >
        <header className="sheet-head">
          <div>
            <p className="kicker">The mirror</p>
            <h2 className="sheet-title">Character sheet</h2>
          </div>
          <button className="panel-close sheet-close" onClick={onClose}>
            <span>Esc</span> Back to the room
          </button>
        </header>

        <div className="sheet-grid">
          {/* ---------- identity ---------- */}
          <motion.aside className="sheet-col sheet-id" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 }}>
            <h2 className="sheet-name">
              Luccas <em>Evans</em>
            </h2>
            <p className="sheet-class">
              <b>AI Product Manager</b>
              <span>Consultant · Builder · Founder</span>
            </p>

            <div className="level">
              <div className="lvl-badge">
                <small>LVL</small>8
              </div>
              <div className="xp">
                <div className="xp-top">
                  <span>8 years of XP</span>
                  <button className="xp-next" onClick={() => onTravel("lighthouse")}>
                    Next level: your project →
                  </button>
                </div>
                <div className="xp-bar">
                  <motion.i initial={{ width: 0 }} animate={{ width: "82%" }} transition={{ delay: 0.5, duration: 1.4, ease: "easeOut" }} />
                </div>
              </div>
            </div>

            <dl className="facts">
              <div>
                <dt>Origin</dt>
                <dd>Rio de Janeiro</dd>
              </div>
              <div>
                <dt>Home base</dt>
                <dd>{CONTACT.location}</dd>
              </div>
              <div>
                <dt>Realms</dt>
                <dd>Brazil · Portugal · USA</dd>
              </div>
              <div>
                <dt>Training</dt>
                <dd>International Relations, UFRJ</dd>
              </div>
            </dl>

            <h3 className="sheet-sec">Titles earned</h3>
            <div className="titles">
              {TITLES.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>

            <h3 className="sheet-sec">Tongues</h3>
            <ul className="tongues">
              {LANGUAGES.map((l) => (
                <li key={l.name}>
                  <span>{l.name}</span>
                  <span className="pips" aria-label={`${l.level} of 5`}>
                    {Array.from({ length: 5 }, (_, i) => (
                      <i key={i} className={i < l.level ? "on" : ""} />
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </motion.aside>

          {/* ---------- paper doll ---------- */}
          <section className="sheet-col sheet-doll">
            <div className="doll">
              <div className="slots">
                {LEFT.map((s, k) => (
                  <ItemSlot key={s} i={item(s)} delay={0.25 + k * 0.06} active={inspect.type === "item" && inspect.i === item(s)} onInspect={setInspect} />
                ))}
              </div>
              {/* on the islands map (?map) the hero stands on a floating island; the home hides it for a wooden frame */}
              <motion.div
                className="portrait hero-stage"
                initial={{ opacity: 0, y: 160 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, type: "spring", stiffness: 60, damping: 13 }}
              >
                <div className="hero-float">
                  <div className="portrait-frame">
                    <img src="/media/profile.jpg" alt="Luccas Evans" />
                  </div>
                  <p className="portrait-plate">The Experimenter</p>
                  <HeroIsland />
                </div>
              </motion.div>
              <div className="slots">
                {RIGHT.map((s, k) => (
                  <ItemSlot key={s} i={item(s)} delay={0.25 + k * 0.06} active={inspect.type === "item" && inspect.i === item(s)} onInspect={setInspect} />
                ))}
              </div>
            </div>

            <div className="action-bar" role="toolbar" aria-label="Abilities">
              {ABILITIES.map((a, i) => (
                <motion.button
                  key={a.title}
                  className={`ability-key ${inspect.type === "ability" && inspect.i === i ? "on" : ""}`}
                  onClick={() => pickAbility(i)}
                  aria-label={a.title}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 + i * 0.05 }}
                >
                  <kbd>{i + 1}</kbd>
                  <span>{ICONS[a.icon] ?? "✦"}</span>
                  {inspect.type === "ability" && inspect.i === i && <i key={cast} className="cooldown" />}
                </motion.button>
              ))}
            </div>

            <Inspector inspect={inspect} />
          </section>

          {/* ---------- stats + skill tree ---------- */}
          <motion.aside className="sheet-col sheet-stats" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 }}>
            <h3 className="sheet-sec">Lifetime stats</h3>
            <div className="lifetime">
              {LIFETIME.map((s, i) => (
                <div key={s.label}>
                  <b>
                    <CountUp value={s.value} delay={0.4 + i * 0.07} />
                    {s.unit && <small> {s.unit}</small>}
                  </b>
                  <span>{s.label}</span>
                </div>
              ))}
            </div>

            <h3 className="sheet-sec">Skills unlocked along the way</h3>
            <ol className="tree">
              {UNLOCKS.map((u, i) => {
                const p = placeById(u.place);
                return (
                  <motion.li key={u.place} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + i * 0.07 }}>
                    <button onClick={() => onTravel(u.place)} title={`Open ${p.name}`}>
                      <span className="node" />
                      <span className="tree-where">
                        {u.year} · {p.name}
                      </span>
                      <span className="tree-skills">
                        {u.skills.map((s) => (
                          <em key={s}>{s}</em>
                        ))}
                      </span>
                    </button>
                  </motion.li>
                );
              })}
            </ol>
          </motion.aside>
        </div>
      </motion.div>
    </motion.div>
  );
}

function ItemSlot({ i, delay, active, onInspect }: { i: number; delay: number; active: boolean; onInspect: (x: Inspect) => void }) {
  const e = EQUIPMENT[i];
  return (
    <motion.button
      className={`slot r-${e.rarity} ${active ? "on" : ""}`}
      onMouseEnter={() => onInspect({ type: "item", i })}
      onFocus={() => onInspect({ type: "item", i })}
      onClick={() => onInspect({ type: "item", i })}
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay, type: "spring", stiffness: 320, damping: 18 }}
      aria-label={`${e.slotName}: ${e.item}`}
    >
      <SlotIcon slot={e.slot} />
      <span className="slot-name">{e.slotName}</span>
      <span className="slot-item">{e.item}</span>
    </motion.button>
  );
}

function Inspector({ inspect }: { inspect: Inspect }) {
  if (inspect.type === "ability") {
    const a = ABILITIES[inspect.i];
    return (
      <motion.div key={"a" + inspect.i} className="inspect" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <p className="inspect-kind">
          Ability <span>· hotkey {inspect.i + 1}</span>
        </p>
        <h4>{a.title}</h4>
        <p>{a.text}</p>
      </motion.div>
    );
  }
  const e = EQUIPMENT[inspect.i];
  return (
    <motion.div key={"i" + inspect.i} className={`inspect r-${e.rarity}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <p className="inspect-kind">
        {e.rarity} · {e.kind} <span>· {e.slotName}</span>
      </p>
      <h4>{e.item}</h4>
      <p>{e.text}</p>
    </motion.div>
  );
}

function CountUp({ value, delay }: { value: string; delay: number }) {
  const m = value.match(/^([^\d]*)([\d,]+)(.*)$/);
  const target = m ? Number(m[2].replace(/,/g, "")) : 0;
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!m || !ref.current) return;
    const el = ref.current;
    const c = animate(0, target, {
      delay,
      duration: 1.2,
      ease: "easeOut",
      onUpdate: (v) => (el.textContent = m[1] + Math.round(v).toLocaleString("en-US") + m[3]),
    });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return <span ref={ref}>{m ? m[1] + "0" + m[3] : value}</span>;
}

function SlotIcon({ slot }: { slot: Slot }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const d: Record<Slot, React.ReactNode> = {
    head: <path d="M5 17v-4a7 7 0 0 1 14 0v4M5 17h14M9 17v3M15 17v3M8 12h8" {...p} />,
    amulet: (
      <>
        <path d="M6 3c0 5 2.5 8 6 9 3.5-1 6-4 6-9" {...p} />
        <path d="M12 12l3.5 4L12 21l-3.5-5z" {...p} />
      </>
    ),
    chest: <path d="M8 3l4 2 4-2 4 3-2 4v10H6V10L4 6zM12 5v15" {...p} />,
    cloak: <path d="M8 3h8l1 4 3 14H4L7 7zM9 7h6" {...p} />,
    boots: <path d="M7 3h5v10l7 3v4H6zM6 16h13" {...p} />,
    main: <path d="M19 3l-9 9M14 3h5v5M6 14l4 4M4 20l4-4M8 12l4 4" {...p} />,
    off: <path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM12 8v8M9 11h6" {...p} />,
    ring: (
      <>
        <circle cx="12" cy="14" r="6" {...p} />
        <path d="M9 4h6l-3 4z" {...p} />
      </>
    ),
    trinket: <path d="M12 3l7 6-7 12-7-12zM5 9h14M9 9l3 12 3-12" {...p} />,
    tome: <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6" {...p} />,
  };
  return (
    <svg viewBox="0 0 24 24" className="slot-icon" aria-hidden>
      {d[slot]}
    </svg>
  );
}

/** A small floating island under the portrait: same grass, rock, plinth and waterfall as the map. */
function HeroIsland() {
  return (
    <svg className="hero-island" viewBox="0 0 340 230" aria-hidden>
      <defs>
        <linearGradient id="hiRock" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6b7090" />
          <stop offset="50%" stopColor="#3a3f5c" />
          <stop offset="100%" stopColor="#1e2238" stopOpacity="0.35" />
        </linearGradient>
        <linearGradient id="hiGrass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#b7c49a" />
          <stop offset="100%" stopColor="#8d9f73" />
        </linearGradient>
        <linearGradient id="hiFall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d8ecf7" stopOpacity=".85" />
          <stop offset="100%" stopColor="#d8ecf7" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M14 62 L40 108 L62 96 L88 150 L112 132 L140 200 L170 226 L196 186 L222 196 L246 140 L270 150 L294 102 L326 62 Z" fill="url(#hiRock)" />
      <path d="M60 90 L84 140 M150 100 L168 190 M230 96 L214 160 M280 86 L268 120" stroke="rgba(0,0,0,.25)" strokeWidth="3" fill="none" strokeLinecap="round" />
      <rect x="250" y="80" width="12" height="110" fill="url(#hiFall)" />
      <line x1="254" y1="80" x2="254" y2="180" className="fall-line" />
      <ellipse cx="170" cy="70" rx="158" ry="40" fill="#4d5a45" />
      <ellipse cx="170" cy="58" rx="158" ry="40" fill="url(#hiGrass)" stroke="#2f3a2b" strokeWidth="2.5" />
      <ellipse cx="170" cy="58" rx="120" ry="26" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="2" />
      {[
        [40, 62, 0.8], [62, 76, 1], [292, 60, 0.9], [270, 78, 0.75], [30, 48, 0.6], [306, 46, 0.65],
      ].map(([x, y, k], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${k})`}>
          <ellipse cy="4" rx="14" ry="5" fill="rgba(0,0,0,.22)" />
          <path d="M0 -44 L15 -12 L-15 -12Z" fill="#3f5a45" />
          <path d="M0 -30 L18 2 L-18 2Z" fill="#344c3a" />
        </g>
      ))}
      <ellipse cx="170" cy="62" rx="92" ry="22" fill="#2b3346" />
      <ellipse cx="170" cy="56" rx="92" ry="22" fill="#59627a" />
      <ellipse cx="170" cy="53" rx="78" ry="16" fill="#6d7690" />
    </svg>
  );
}
