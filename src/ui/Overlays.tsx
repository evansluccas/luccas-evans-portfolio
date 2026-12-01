import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import DOMPurify from "dompurify";
import { CONTACT, PROJECTS, VOYAGE, placeById, projectBySlug } from "../data/world";

const ROLES = ["AI Product Manager", "AI Consultant", "Builder", "Founder"];

export function useTypewriter(words: string[], enabled = true) {
  const [text, setText] = useState(enabled ? "" : words[0]);
  useEffect(() => {
    if (!enabled) return;
    let w = 0, i = 0, del = false, t: number;
    const tick = () => {
      const word = words[w];
      i += del ? -1 : 1;
      setText(word.slice(0, i));
      let wait = del ? 45 : 85;
      if (!del && i === word.length) { del = true; wait = 1700; }
      else if (del && i === 0) { del = false; w = (w + 1) % words.length; wait = 350; }
      t = window.setTimeout(tick, wait);
    };
    t = window.setTimeout(tick, 500);
    return () => clearTimeout(t);
  }, [words, enabled]);
  return text;
}

export function Intro({ onStart, onLog, reduced }: { onStart: () => void; onLog: () => void; reduced: boolean }) {
  const role = useTypewriter(ROLES, !reduced);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Enter" && onStart();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onStart]);
  const letters = "Luccas".split("");
  return (
    <motion.div className="intro-screen" exit={{ opacity: 0, transition: { duration: 0.9 } }}>
      <motion.div className="intro-inner" exit={{ scale: 1.08, opacity: 0, transition: { duration: 0.6 } }}>
        <motion.p className="intro-eyebrow" initial={{ opacity: 0, letterSpacing: "0.6em" }} animate={{ opacity: 1, letterSpacing: "0.32em" }} transition={{ duration: 1.4 }}>
          An AI product journey · 2015 — now
        </motion.p>
        <p className="intro-role">
          <span>{role}</span>
          <i className="caret" />
        </p>
        <h1 className="intro-name">
          {letters.map((c, i) => (
            <motion.span key={i} initial={{ y: "110%", rotate: 6 }} animate={{ y: 0, rotate: 0 }} transition={{ delay: 0.2 + i * 0.05, type: "spring", stiffness: 160, damping: 18 }}>
              {c}
            </motion.span>
          ))}{" "}
          <motion.em initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.7, duration: 0.8 }}>
            Evans
          </motion.em>
        </h1>
        <motion.p className="intro-tag" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }}>
          I turn AI into products that move revenue.
        </motion.p>
        <motion.p className="intro-sub" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.3 }}>
          8 years building products across insurtech, edtech and healthtech, from my own VC-backed startup to AI agents and growth programs for companies in Brazil, Europe and the US. Today I help teams find where AI fits, and ship it. Come in: my study holds the whole story.
        </motion.p>
        <motion.div className="intro-actions" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.6 }}>
          <button className="start" onClick={onStart} autoFocus>
            <span className="start-key">↵</span> Begin the journey
          </button>
          <button className="ghost" onClick={onLog}>In a hurry? See the voyage</button>
          <a className="ghost" href={CONTACT.resume} download>Resume (PDF)</a>
        </motion.div>
      </motion.div>
      <motion.p className="intro-hint" initial={{ opacity: 0 }} animate={{ opacity: 0.7 }} transition={{ delay: 2.4 }}>
        {VOYAGE.length} chapters · {PROJECTS.length} chronicles · 3 continents
      </motion.p>
    </motion.div>
  );
}

export type LogMode = "voyage" | "chronicles";

/** The Voyage (career chapters) or the Chronicles (case studies), opened from the room. */
export function QuestLog({ mode = "voyage", visited, onClose, onTravel, onRead }: { mode?: LogMode; visited: Set<string>; onClose: () => void; onTravel: (id: string) => void; onRead: (slug: string) => void }) {
  if (mode === "chronicles") {
    return (
      <Modal onClose={onClose} className="log chronicles">
        <p className="kicker">The bookshelf</p>
        <h2 className="panel-title">Chronicles</h2>
        <p className="log-lede">Case studies from the road: the situation, the move, and what it was worth.</p>
        <ul className="log-quests books">
          {PROJECTS.map((p, i) => (
            <li key={p.slug} style={{ ["--i" as string]: i }}>
              <span className="book-spine" aria-hidden />
              <div>
                <b>{p.title}</b>
                <p>{p.summary}</p>
                <div className="tags">
                  {p.tags.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
              </div>
              {p.chronicle ? (
                <button className="pbtn" onClick={() => onRead(p.slug)}>
                  Read
                </button>
              ) : (
                <span className="book-soon">Summary only</span>
              )}
            </li>
          ))}
        </ul>
      </Modal>
    );
  }
  return (
    <Modal onClose={onClose} className="log voyage">
      <p className="kicker">The map on the wall</p>
      <h2 className="panel-title">The Voyage</h2>
      <p className="log-lede">Every chapter of the journey so far. Open one to read it.</p>
      <ol className="log-list">
        {VOYAGE.map((id) => {
          const p = placeById(id);
          return (
            <li key={id} className={visited.has(id) ? "done" : ""}>
              <button onClick={() => onTravel(id)}>
                <span className="yr">{p.year ?? "Now"}</span>
                <span>
                  <b>{p.company ?? p.name}</b>
                  <small>
                    {p.role ?? p.kicker}
                    {p.city ? ` · ${p.city}` : ""}
                  </small>
                </span>
                <span className="go">{visited.has(id) ? "✓" : "→"}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </Modal>
  );
}

/** The trophy shelf: every achievement, chapter by chapter. */
export function Trophies({ onClose, onTravel }: { onClose: () => void; onTravel: (id: string) => void }) {
  const chapters = VOYAGE.map(placeById).filter((p) => p.loot?.length);
  return (
    <Modal onClose={onClose} className="log trophies">
      <p className="kicker">The trophy shelf</p>
      <h2 className="panel-title">Trophies</h2>
      <p className="log-lede">What each chapter was worth, in numbers.</p>
      {chapters.map((p) => (
        <section key={p.id} className="trophy-row">
          <button className="trophy-head" onClick={() => onTravel(p.id)}>
            <span className="yr">{p.year}</span> <b>{p.company}</b> <small>{p.role}</small> <span className="go">→</span>
          </button>
          <div className="loot">
            {p.loot!.map((l) => (
              <div key={l.value + l.label} className="loot-card">
                <b>{l.value}</b>
                <span>{l.label}</span>
              </div>
            ))}
          </div>
        </section>
      ))}
    </Modal>
  );
}

export function Reader({ slug, onClose }: { slug: string; onClose: () => void }) {
  const p = projectBySlug(slug);
  const html = useMemo(() => DOMPurify.sanitize(p.chronicle ?? ""), [p]);
  return (
    <Modal onClose={onClose} className="reader">
      <p className="kicker">Chronicle</p>
      <h2 className="panel-title">{p.title}</h2>
      <p className="reader-sum">{p.summary}</p>
      <div className="tags">
        {p.tags.map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>
      <article className="chronicle" dangerouslySetInnerHTML={{ __html: html }} />
    </Modal>
  );
}

function Modal({ children, onClose, className }: { children: React.ReactNode; onClose: () => void; className: string }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && (e.stopImmediatePropagation(), onClose());
    window.addEventListener("keydown", k, true);
    return () => window.removeEventListener("keydown", k, true);
  }, [onClose]);
  return (
    <motion.div className="modal-wrap" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div
        className={`modal ${className}`}
        role="dialog"
        aria-modal="true"
        initial={{ y: 40, opacity: 0, rotateX: 8 }}
        animate={{ y: 0, opacity: 1, rotateX: 0 }}
        exit={{ y: 30, opacity: 0 }}
        transition={{ type: "spring", stiffness: 220, damping: 26 }}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="panel-close" onClick={onClose} aria-label="Close">
          <span>Esc</span> Close
        </button>
        <div className="modal-scroll">{children}</div>
      </motion.div>
    </motion.div>
  );
}

export function Toast({ children }: { children: React.ReactNode }) {
  return (
    <motion.div className="toast" initial={{ y: 40, opacity: 0, scale: 0.9 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 20, opacity: 0 }}>
      {children}
    </motion.div>
  );
}
