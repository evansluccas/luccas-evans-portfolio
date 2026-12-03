import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ABILITIES, CERTIFICATIONS, CONTACT, COURSES, LANGUAGES, OFFERS, STORIES, TOOLBELT, VOYAGE, placeById, projectBySlug, type Place, type Project } from "../data/world";

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.15 } },
};
const rise = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 260, damping: 26 } },
};

type Props = {
  place: Place;
  onClose: () => void;
  onTravel: (id: string) => void;
  onRead: (slug: string) => void;
  visitedCount: number;
};

export function Panel({ place, onClose, onTravel, onRead }: Props) {
  const vi = VOYAGE.indexOf(place.id);
  const next = vi >= 0 && vi < VOYAGE.length - 1 ? placeById(VOYAGE[vi + 1]) : null;
  const prev = vi > 0 ? placeById(VOYAGE[vi - 1]) : null;

  return (
    <motion.aside
      className="panel"
      initial={{ x: "105%", opacity: 0.4 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: "105%", opacity: 0, transition: { duration: 0.25 } }}
      transition={{ type: "spring", stiffness: 220, damping: 30 }}
      aria-label={place.name}
    >
      <button className="panel-close" onClick={onClose} aria-label="Close">
        <span>Esc</span> Close
      </button>
      <motion.div className="panel-scroll" variants={stagger} initial="hidden" animate="show" key={place.id}>
        <motion.p variants={rise} className="kicker">
          {place.kicker}
          {place.current && <em className="now-tag">Current chapter</em>}
        </motion.p>
        <motion.h2 variants={rise} className="panel-title">{place.name}</motion.h2>
        {place.company && (
          <motion.p variants={rise} className="role-line">
            <span>{place.role}</span> <i>at</i> <b>{place.company}</b>
          </motion.p>
        )}
        {(place.city || place.org) && (
          <motion.div variants={rise} className="meta">
            {place.city && (
              <span className="meta-where">
                <i aria-hidden>⌖</i> {place.city} · {place.period}
              </span>
            )}
            {place.org && <span className="meta-org">{place.org}</span>}
          </motion.div>
        )}
        <motion.blockquote variants={rise} className="intro">{place.intro}</motion.blockquote>
        {place.body && <motion.p variants={rise} className="body">{place.body}</motion.p>}

        {place.loot && (
          <motion.section variants={rise}>
            <h3 className="sec">Achievements unlocked <em>{place.loot.length}</em></h3>
            <div className="loot">
              {place.loot.map((l, i) => (
                <motion.div
                  key={l.value + i}
                  className="loot-card"
                  initial={{ opacity: 0, scale: 0.85, rotate: -2 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  transition={{ delay: 0.35 + i * 0.08, type: "spring", stiffness: 300, damping: 20 }}
                >
                  <b>{l.value}</b>
                  <span>{l.label}</span>
                </motion.div>
              ))}
            </div>
          </motion.section>
        )}

        {place.kind === "chapter" && place.projects && (
          <motion.section variants={rise}>
            <h3 className="sec">Quests completed in this chapter <em>{place.projects.length}</em></h3>
            {place.projects.map((slug) => (
              <Quest key={slug} p={projectBySlug(slug)} onRead={onRead} />
            ))}
          </motion.section>
        )}

        {place.kind === "academy" && <Academy />}
        {place.kind === "guild" && <Guild />}
        {place.kind === "lighthouse" && <Lighthouse />}

        {place.memories && (
          <motion.section variants={rise}>
            <h3 className="sec">{place.kind === "camp" ? "Memories" : place.memories.length > 1 ? "Memories from this chapter" : "A memory from this chapter"}</h3>
            <div className={`polaroids ${place.memories.length > 1 ? "grid" : ""}`}>
              {place.memories.map((i, k) => (
                <figure key={i} className="polaroid" style={{ ["--r" as string]: `${((k * 37) % 9) - 4}deg` }}>
                  <img src={STORIES[i].src} alt="" loading="lazy" />
                  <figcaption>{STORIES[i].caption}</figcaption>
                </figure>
              ))}
            </div>
          </motion.section>
        )}

        {(next || prev) && (
          <motion.nav variants={rise} className="voyage-nav">
            {prev ? (
              <button onClick={() => onTravel(prev.id)}>
                <small>← Previous chapter</small>
                {prev.name}
                {prev.teaser && <span className="teaser">{prev.teaser}</span>}
              </button>
            ) : <span />}
            {next && (
              <button className="primary" onClick={() => onTravel(next.id)}>
                <small>Continue the voyage →</small>
                {next.name}
                {next.teaser && <span className="teaser">{next.teaser}</span>}
              </button>
            )}
          </motion.nav>
        )}
      </motion.div>
    </motion.aside>
  );
}

const STAR_LABELS: [keyof Project["star"], string][] = [
  ["situation", "The situation"],
  ["task", "The mission"],
  ["action", "The move"],
  ["result", "The loot"],
];

export function Quest({ p, onRead }: { p: Project; onRead: (slug: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <article className={`quest ${open ? "open" : ""}`}>
      <button className="quest-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="quest-seal" aria-hidden>✦</span>
        <span>
          <b>{p.title}</b>
          <span className="quest-sum">{p.summary}</span>
        </span>
        <span className="chev" aria-hidden>{open ? "−" : "+"}</span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            className="quest-body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <ol className="star">
              {STAR_LABELS.map(([k, label]) => (
                <li key={k} className={k === "result" ? "is-loot" : ""}>
                  <small>{label}</small>
                  <p>{p.star[k]}</p>
                </li>
              ))}
            </ol>
            <div className="quest-foot">
              <div className="tags">
                {p.tags.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
              {p.chronicle && (
                <button className="link" onClick={() => onRead(p.slug)}>
                  Read the full chronicle →
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
}

const ICONS: Record<string, string> = { Sparkles: "✧", Code2: "⌘", Target: "◎", Award: "✶", Zap: "ϟ", Briefcase: "⚑", Lightbulb: "◐" };

function Guild() {
  return (
    <>
      <motion.section variants={rise}>
        <h3 className="sec">Abilities</h3>
        <div className="abilities">
          {ABILITIES.map((a, i) => (
            <div key={a.title} className="ability">
              <span className="ab-icon">{ICONS[a.icon] ?? "✦"}</span>
              <div>
                <b>
                  <small>0{i + 1}</small> {a.title}
                </b>
                <p>{a.text}</p>
              </div>
            </div>
          ))}
        </div>
      </motion.section>
      <motion.section variants={rise}>
        <h3 className="sec">Languages</h3>
        <ul className="langs">
          {LANGUAGES.map((l) => (
            <li key={l.name}>
              <span>{l.name}</span>
              <span className="pips" aria-label={`${l.level} of 5`}>
                {Array.from({ length: 5 }, (_, i) => (
                  <i key={i} className={i < l.level ? "on" : ""} />
                ))}
              </span>
              <small>{l.note}</small>
            </li>
          ))}
        </ul>
      </motion.section>
      <motion.section variants={rise}>
        <h3 className="sec">Toolbelt</h3>
        {TOOLBELT.map((g) => (
          <div key={g.group} className="belt">
            <small>{g.group}</small>
            <div className="tags big">
              {g.items.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
          </div>
        ))}
      </motion.section>
    </>
  );
}

function Lighthouse() {
  return (
    <>
    <motion.section variants={rise}>
      <h3 className="sec">Where I can help</h3>
      <ol className="offers">
        {OFFERS.map((o, i) => (
          <li key={o.title}>
            <span className="offer-n">0{i + 1}</span>
            <div>
              <b>{o.title}</b>
              <p>{o.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </motion.section>
    <motion.section variants={rise} className="signal">
      <h3 className="sec">Knock on the door</h3>
      <a className="signal-main" href={`mailto:${CONTACT.email}?subject=${encodeURIComponent("Let's build something with AI")}`}>
        <small>Tell me what you're building</small>
        {CONTACT.email}
      </a>
      <div className="signal-row">
        <a href={CONTACT.linkedin} target="_blank" rel="noreferrer">
          <small>LinkedIn</small>/in/luccasevans ↗
        </a>
        <a href={CONTACT.resume} download>
          <small>Track record</small>Resume (PDF) ↓
        </a>
      </div>
      <p className="here">
        <small>Based in</small>
        {CONTACT.location} · working with teams in Brazil, Europe and the US
      </p>
    </motion.section>
    </>
  );
}

function Academy() {
  return (
    <>
      <motion.section variants={rise}>
        <h3 className="sec">Certifications earned <em>{CERTIFICATIONS.length}</em></h3>
        <ul className="badges">
          {CERTIFICATIONS.map((c) => (
            <li key={c}>
              <span aria-hidden>✶</span>
              {c}
            </li>
          ))}
        </ul>
      </motion.section>
      <motion.section variants={rise}>
        <h3 className="sec">Training</h3>
        <div className="tags big">
          {COURSES.map((c) => (
            <span key={c}>{c}</span>
          ))}
        </div>
      </motion.section>
    </>
  );
}
