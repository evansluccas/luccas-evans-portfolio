/** The HUD for the pixel home: wooden frames, pixel icons, parchment labels. */
import { motion } from "framer-motion";
import { CONTACT } from "../data/world";
import { TOD_LABEL, type Tod } from "../timeOfDay";
import { useTypewriter } from "./Overlays";
import { PixelIcon } from "./PixelIcon";

const ROLES = ["AI Product Manager", "AI Consultant", "Builder", "Founder"];

const RESOURCES = [
  { icon: "coin", value: "$3M+", hint: "Revenue directly generated" },
  { icon: "gem", value: "1M+", hint: "Users impacted" },
  { icon: "scroll", value: "3,000+", hint: "People trained" },
  { icon: "mug", value: "1023", hint: "Cups of coffee" },
];

type Props = {
  read: number;
  total: number;
  reduced: boolean;
  tod: Tod;
  onCycleTod: () => void;
  onHero: () => void;
  onVoyage: () => void;
  onChronicles: () => void;
  onTrophies: () => void;
  onContact: () => void;
  /** "frame": portrait, resources and progress (drawn inside the room frame); "menu": the side menu (outside). */
  part: "frame" | "menu";
};

export function MedievalHud({ read, total, reduced, tod, onCycleTod, onHero, onVoyage, onChronicles, onTrophies, onContact, part }: Props) {
  const role = useTypewriter(ROLES, !reduced && part === "frame");
  if (part === "menu") {
    return (
    <motion.nav className="mh-menu" initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.6 }} aria-label="Menu">
      <MenuBtn icon="shield" label="Hero" hotkey="C" onClick={onHero} />
      <MenuBtn icon="map" label="Voyage" hotkey="L" onClick={onVoyage} badge={total - read > 0 ? total - read : undefined} />
      <MenuBtn icon="book" label="Chronicles" onClick={onChronicles} />
      <MenuBtn icon="trophy" label="Trophies" onClick={onTrophies} />
      <MenuBtn icon="letter" label="Contact" onClick={onContact} />
      <a className="mh-btn" href={CONTACT.resume} download>
        <span className="mh-ico">
          <PixelIcon name="scroll" size={26} />
        </span>
        <span className="mh-label">Resume</span>
      </a>
    </motion.nav>
    );
  }
  return (
    <>
      <motion.button className="mh-player pframe" onClick={onHero} initial={{ x: -40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.3 }} aria-label="Open character sheet">
        <span className="mh-portrait">
          <img src="/home/portrait-luccas.webp" alt="" />
          <span className="mh-lvl">
            <small>LV</small>8
          </span>
        </span>
        <span className="mh-id">
          <b>Luccas Evans</b>
          <span className="mh-role">
            {role}
            <i className="caret" />
          </span>
          <span className="mh-xp" aria-label="82% to level 9">
            {Array.from({ length: 10 }, (_, i) => (
              <i key={i} className={i < 8 ? "on" : i === 8 ? "half" : ""} />
            ))}
          </span>
        </span>
      </motion.button>

      <motion.div className="mh-res pframe" initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.45 }}>
        {RESOURCES.map((r) => (
          <div key={r.icon} className="mh-pill" title={r.hint}>
            <PixelIcon name={r.icon} size={22} />
            <b>{r.value}</b>
            <span className="tip">{r.hint}</span>
          </div>
        ))}
        <button className={`mh-tod tod-${tod}`} onClick={onCycleTod} title={`${TOD_LABEL[tod]}: from your local time. Click to change.`}>
          <span className="tod-ico" aria-hidden />
          <em>{TOD_LABEL[tod]}</em>
        </button>
      </motion.div>


      <motion.div className="mh-journey pframe" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.7 }}>
        <span>
          Chapters read <b>{read}</b>/{total}
        </span>
        <div className="mh-bar">
          {Array.from({ length: total }, (_, i) => (
            <i key={i} className={i < read ? "on" : ""} />
          ))}
        </div>
      </motion.div>
    </>
  );
}

function MenuBtn({ icon, label, hotkey, badge, onClick }: { icon: string; label: string; hotkey?: string; badge?: number; onClick: () => void }) {
  return (
    <button className="mh-btn" onClick={onClick}>
      <span className="mh-ico">
        <PixelIcon name={icon} size={26} />
        {badge !== undefined && <span className="mh-badge">{badge}</span>}
      </span>
      <span className="mh-label">{label}</span>
      {hotkey && <kbd>{hotkey}</kbd>}
    </button>
  );
}
