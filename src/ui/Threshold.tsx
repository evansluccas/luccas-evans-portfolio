/** Crossing the threshold: the door into the study, then the host's welcome. */
import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import type { Tod } from "../timeOfDay";

/* ---------- the door ---------- */

const CAPTION = "At the edge of the map stands a small house. Warm light leaks under the door.";

/**
 * A night scene with a wooden door. The doors swing open, the light floods out and the
 * study is revealed behind it. Click / any key skips ahead. Timers, not frames, drive it.
 */
export function Threshold({ onDone }: { onDone: () => void }) {
  const [stage, setStage] = useState<"knock" | "open" | "flood">("knock");
  const [typed, setTyped] = useState(0);
  const done = useRef(false);
  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    onDone();
  }, [onDone]);

  useEffect(() => {
    const t: number[] = [];
    for (let i = 1; i <= CAPTION.length; i++) t.push(window.setTimeout(() => setTyped(i), 250 + i * 28));
    const typedAt = 250 + CAPTION.length * 28;
    t.push(window.setTimeout(() => setStage("open"), typedAt + 650));
    t.push(window.setTimeout(() => setStage("flood"), typedAt + 1500));
    t.push(window.setTimeout(finish, typedAt + 2300));
    return () => t.forEach(clearTimeout);
  }, [finish]);

  // skip: first press opens the door, second goes straight in
  const skip = useCallback(() => {
    setTyped(CAPTION.length);
    if (stage === "knock") {
      setStage("open");
      window.setTimeout(() => setStage("flood"), 700);
      window.setTimeout(finish, 1400);
    } else finish();
  }, [stage, finish]);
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
    <motion.div className={`threshold st-${stage}`} onClick={skip} initial={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.8 } }} aria-label="Entering the study">
      <div className="th-stars" aria-hidden />
      <div className="th-house" aria-hidden>
        <div className="th-wall" />
        <div className="th-lantern l" />
        <div className="th-lantern r" />
        <div className="th-frame">
          <div className="th-light" />
          <div className="th-leaf left">
            <i className="band a" />
            <i className="band b" />
            <i className="ring" />
          </div>
          <div className="th-leaf right">
            <i className="band a" />
            <i className="band b" />
          </div>
        </div>
        <div className="th-step" />
        <div className="th-spill" />
      </div>
      <p className="th-caption">
        {CAPTION.slice(0, typed)}
        <i className="caret" />
      </p>
      <p className="th-skip">Click or press any key</p>
      <div className="th-flood" aria-hidden />
    </motion.div>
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
        if (last && full) return e.key === "Enter" ? onVoyage() : onClose();
        advance();
      }
    };
    window.addEventListener("keydown", k, true);
    return () => window.removeEventListener("keydown", k, true);
  }, [advance, last, full, onClose, onVoyage]);

  return (
    <motion.div
      className="host"
      role="dialog"
      aria-label="Welcome"
      initial={{ y: 60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 40, opacity: 0 }}
      transition={{ type: "spring", stiffness: 240, damping: 26 }}
      onClick={() => !(last && full) && advance()}
    >
      <div className="host-portrait" aria-hidden>
        <img src="/media/profile.jpg" alt="" />
      </div>
      <div className="host-body">
        <p className="host-name">
          Luccas <small>· your host</small>
        </p>
        <p className="host-line" aria-live="polite">
          {text.slice(0, n)}
          {!full && <i className="caret" />}
        </p>
        {last && full ? (
          <div className="narr-actions">
            <button className="start small" onClick={onVoyage} autoFocus>
              Show me the voyage
            </button>
            <button className="ghost" onClick={onClose}>
              I'll look around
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
