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
          <p>
            <span className="kicker">The Guild Hall</span> Character sheet
          </p>
          <button className="sheet-close" onClick={onClose}>
            <kbd>Esc</kbd> Back to map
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
              <motion.div className="portrait" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2, duration: 0.6 }}>
                <div className="portrait-frame">
                  <img src="/media/profile.jpg" alt="Luccas Evans" />
                </div>
                <div className="embers" aria-hidden>
                  {Array.from({ length: 10 }, (_, i) => (
                    <i key={i} style={{ left: `${8 + i * 9}%`, animationDelay: `${i * -0.7}s` }} />
                  ))}
                </div>
                <p className="portrait-plate">The Experimenter</p>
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
                    <button onClick={() => onTravel(u.place)} title={`Travel to ${p.name}`}>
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
