/** EXPERIMENT: choose a traveler before entering the home. */
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ROWS, SHEET, sheetSrc, type Facing, type Look } from "./scene";

const OPTIONS: { look: Look; name: string; line: string }[] = [
  { look: "a", name: "The Explorer", line: "Short hair, teal travel coat." },
  { look: "b", name: "The Pathfinder", line: "Long hair, coral cloak." },
];

function Preview({ look, active }: { look: Look; active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    const img = new Image();
    img.src = sheetSrc(look);
    let raf = 0;
    const faces: Facing[] = ["dr", "dl", "ul", "ur"];
    const loop = (t: number) => {
      ctx.clearRect(0, 0, SHEET.cellW, SHEET.cellH);
      if (img.complete) {
        const facing = active ? faces[Math.floor(t / 1100) % 4] : "dr";
        const col = active ? [1, 0, 2, 0][Math.floor(t / 130) % 4] : 0;
        ctx.drawImage(img, col * SHEET.cellW, ROWS[look][facing] * SHEET.cellH, SHEET.cellW, SHEET.cellH, 0, 0, SHEET.cellW, SHEET.cellH);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [look, active]);
  return <canvas ref={ref} width={SHEET.cellW} height={SHEET.cellH} className="pick-sprite" aria-hidden />;
}

export function CharacterPick({ onPick }: { onPick: (l: Look) => void }) {
  const [hover, setHover] = useState<Look>("a");
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") setHover((h) => (h === "a" ? "b" : "a"));
      if (e.key === "Enter") onPick(hover);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [hover, onPick]);

  return (
    <motion.div className="pick" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="pick-inner">
        <p className="kicker">Before we begin</p>
        <h2 className="pick-title">Choose your traveler</h2>
        <div className="pick-cards">
          {OPTIONS.map((o) => (
            <button
              key={o.look}
              className={`pick-card ${hover === o.look ? "on" : ""}`}
              onMouseEnter={() => setHover(o.look)}
              onFocus={() => setHover(o.look)}
              onClick={() => onPick(o.look)}
            >
              <Preview look={o.look} active={hover === o.look} />
              <b>{o.name}</b>
              <span>{o.line}</span>
            </button>
          ))}
        </div>
        <p className="pick-hint">← → to choose · Enter to start</p>
      </div>
    </motion.div>
  );
}
