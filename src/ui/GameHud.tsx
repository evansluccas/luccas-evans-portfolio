/** Game-style HUD used by the "realm" map style (see src/config.ts). */
import { motion } from "framer-motion";
import { CONTACT } from "../data/world";
import { useTypewriter } from "./Overlays";
import { TOD_LABEL, type Tod } from "../timeOfDay";

const ROLES = ["AI Product Manager", "AI Consultant", "Builder", "Founder"];

type Props = {
  visited: number;
  total: number;
  reduced: boolean;
  onLog: () => void;
  onRecenter: () => void;
  onCharacter: () => void;
  onContact: () => void;
  tod: Tod;
  onCycleTod: () => void;
  home?: boolean; // EXPERIMENT: inside the pixel home
  onHome?: () => void;
};

const RESOURCES = [
  { key: "gold", value: "$3M+", hint: "Revenue directly generated", icon: "coin" },
  { key: "reach", value: "1M+", hint: "Users impacted", icon: "gem" },
  { key: "trained", value: "3,000+", hint: "People trained", icon: "scroll" },
  { key: "coffee", value: "1023", hint: "Cups of coffee", icon: "cup" },
] as const;

export function GameHud({ visited, total, reduced, onLog, onRecenter, onCharacter, onContact, tod, onCycleTod, home, onHome }: Props) {
  const role = useTypewriter(ROLES, !reduced);
  const left = total - visited;
  return (
    <>
      <motion.button className="gh-player" onClick={onCharacter} initial={{ x: -40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.3 }} aria-label="Open character sheet">
        <span className="gh-portrait">
          <img src="/media/profile.jpg" alt="" />
          <span className="gh-lvl">8</span>
        </span>
        <span className="gh-id">
          <b>Luccas Evans</b>
          <span className="gh-role">
            {role}
            <i className="caret" />
          </span>
          <span className="gh-xp">
            <i style={{ width: "82%" }} />
            <em>Lv. 8 · 82%</em>
          </span>
        </span>
      </motion.button>

      <motion.div className="gh-res" initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.45 }}>
        {RESOURCES.map((r) => (
          <div key={r.key} className="gh-pill" title={r.hint}>
            <ResIcon kind={r.icon} />
            <b>{r.value}</b>
            <span className="tip">{r.hint}</span>
          </div>
        ))}
        <button className={`gh-tod tod-${tod}`} onClick={onCycleTod} title={`${TOD_LABEL[tod]}: based on your local time. Click to change.`} aria-label={`Time of day: ${TOD_LABEL[tod]}. Click to change.`}>
          <span className="tod-ico" aria-hidden />
          <em>{TOD_LABEL[tod]}</em>
        </button>
        <button className="gh-plus" onClick={onContact} title="Work with me">
          +
        </button>
      </motion.div>

      <motion.nav className="gh-menu" initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.6 }} aria-label="Game menu">
        <MenuBtn label="Hero" hotkey="C" icon="hero" onClick={onCharacter} />
        <MenuBtn label="Quests" hotkey="L" icon="quests" onClick={onLog} alert={left > 0 ? left : undefined} />
        <MenuBtn label="Contact" icon="mail" onClick={onContact} />
        <MenuBtn label="Resume" icon="bag" href={CONTACT.resume} />
        {home ? (
          <MenuBtn label="World" icon="world" onClick={onRecenter} />
        ) : (
          <>
            <MenuBtn label="World" hotkey="0" icon="world" onClick={onRecenter} />
            {onHome && <MenuBtn label="Home" hotkey="H" icon="home" onClick={onHome} />}
          </>
        )}
      </motion.nav>

      <motion.div className="gh-journey" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.7 }}>
        <span>
          Journey <b>{visited}</b>/{total}
        </span>
        <div className="bar">
          <motion.i animate={{ width: `${(visited / total) * 100}%` }} />
        </div>
      </motion.div>
    </>
  );
}

function MenuBtn({ label, icon, onClick, href, hotkey, alert }: { label: string; icon: string; onClick?: () => void; href?: string; hotkey?: string; alert?: number }) {
  const inner = (
    <>
      <span className="gh-ico">
        <MenuIcon kind={icon} />
        {alert !== undefined && <span className="gh-alert">{alert}</span>}
      </span>
      <span className="gh-label">{label}</span>
      {hotkey && <kbd>{hotkey}</kbd>}
    </>
  );
  return href ? (
    <a className="gh-btn" href={href} download>
      {inner}
    </a>
  ) : (
    <button className="gh-btn" onClick={onClick}>
      {inner}
    </button>
  );
}

const sp = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

function MenuIcon({ kind }: { kind: string }) {
  const d: Record<string, React.ReactNode> = {
    hero: <path d="M12 3l6 3v5c0 4-2.6 7-6 9-3.4-2-6-5-6-9V6zM9 11l2 2 4-4" {...sp} />,
    quests: <path d="M7 3h10a2 2 0 0 1 2 2v14l-3-2-3 2-3-2-3 2V5a2 2 0 0 1 2-2zM9 8h6M9 12h6" {...sp} />,
    mail: <path d="M4 6h16v12H4zM4 7l8 6 8-6" {...sp} />,
    bag: <path d="M6 8h12l-1 12H7zM9 8V6a3 3 0 0 1 6 0v2" {...sp} />,
    home: <path d="M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6" {...sp} />,
    world: (
      <>
        <circle cx="12" cy="12" r="8" {...sp} />
        <path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16" {...sp} />
      </>
    ),
  };
  return <svg viewBox="0 0 24 24">{d[kind]}</svg>;
}

function ResIcon({ kind }: { kind: string }) {
  switch (kind) {
    case "coin":
      return (
        <svg viewBox="0 0 24 24" className="res-ico coin">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v10M9.5 9.5c0-1 1-1.5 2.5-1.5s2.5.6 2.5 1.6c0 2.4-5 1.4-5 3.8 0 1 1 1.6 2.5 1.6s2.5-.5 2.5-1.5" fill="none" />
        </svg>
      );
    case "gem":
      return (
        <svg viewBox="0 0 24 24" className="res-ico gem">
          <path d="M7 4h10l4 6-9 11L3 10z" />
          <path d="M3 10h18M9 4l3 17 3-17" fill="none" />
        </svg>
      );
    case "scroll":
      return (
        <svg viewBox="0 0 24 24" className="res-ico scroll">
          <path d="M6 4h11a3 3 0 0 1 0 6H8v8a2 2 0 0 1-4 0V6a2 2 0 0 1 2-2z" />
          <path d="M10 14h6M10 17h4" fill="none" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className="res-ico cup">
          <path d="M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z" />
          <path d="M16 11h2a2 2 0 0 1 0 4h-2M8 3c0 2 2 2 2 4M12 3c0 2 2 2 2 4" fill="none" />
        </svg>
      );
  }
}
