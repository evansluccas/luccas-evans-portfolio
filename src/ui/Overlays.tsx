import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import DOMPurify from "dompurify";
import { CONTACT, PLACES, PROJECTS, VOYAGE, placeById, projectBySlug } from "../data/world";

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
          8 years building products across insurtech, edtech and healthtech, from my own VC-backed startup to AI agents and growth programs for companies in Brazil, Europe and the US. Today I help teams find where AI fits, and ship it. This is the map of how I got here.
        </motion.p>
        <motion.div className="intro-actions" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.6 }}>
          <button className="start" onClick={onStart} autoFocus>
            <span className="start-key">↵</span> Begin the journey
          </button>
          <button className="ghost" onClick={onLog}>In a hurry? Open the quest log</button>
          <a className="ghost" href={CONTACT.resume} download>Resume (PDF)</a>
        </motion.div>
      </motion.div>
      <motion.p className="intro-hint" initial={{ opacity: 0 }} animate={{ opacity: 0.7 }} transition={{ delay: 2.4 }}>
        {PLACES.length} places · {PROJECTS.length} quests · 3 continents
      </motion.p>
    </motion.div>
  );
}

export function QuestLog({ visited, onClose, onTravel, onRead }: { visited: Set<string>; onClose: () => void; onTravel: (id: string) => void; onRead: (slug: string) => void }) {
  const others = PLACES.filter((p) => !VOYAGE.includes(p.id));
  return (
    <Modal onClose={onClose} className="log">
      <p className="kicker">Quest log</p>
      <h2 className="panel-title">The whole story, at a glance</h2>
      <div className="log-cols">
        <section>
          <h3 className="sec">The voyage</h3>
          <ol className="log-list">
            {VOYAGE.map((id) => {
              const p = placeById(id);
              return (
                <li key={id} className={visited.has(id) ? "done" : ""}>
                  <button onClick={() => onTravel(id)}>
                    <span className="yr">{p.year ?? "Now"}</span>
                    <span>
                      <b>{p.company ?? p.name}</b>
                      <small>{p.role ?? p.kicker}</small>
                    </span>
                    <span className="go">{visited.has(id) ? "✓" : "→"}</span>
                  </button>
                </li>
              );
            })}
            {others.map((p) => (
              <li key={p.id} className={visited.has(p.id) ? "done" : ""}>
                <button onClick={() => onTravel(p.id)}>
                  <span className="yr">✦</span>
                  <span>
                    <b>{p.name}</b>
                    <small>{p.kicker}</small>
                  </span>
                  <span className="go">{visited.has(p.id) ? "✓" : "→"}</span>
                </button>
              </li>
            ))}
          </ol>
        </section>
        <section>
          <h3 className="sec">Quests</h3>
          <ul className="log-quests">
            {PROJECTS.map((p) => (
              <li key={p.slug}>
                <b>{p.title}</b>
                <p>{p.summary}</p>
                {p.chronicle && (
                  <button className="link" onClick={() => onRead(p.slug)}>
                    Read the chronicle →
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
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
