import type { Place } from "../data/world";

/** Ink-drawn landmark icons, drawn in a 100x100 box centred on (0,0). */
export function Glyph({ kind }: { kind: Place["glyph"] }) {
  const s = { fill: "none", stroke: "var(--ink)", strokeWidth: 3.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const fill = { ...s, fill: "var(--land-2)" };
  switch (kind) {
    case "workshop":
      return (
        <g>
          <path d="M-30 22 V-6 L0 -30 L30 -6 V22 Z" {...fill} />
          <rect x="-10" y="2" width="20" height="20" {...s} />
          <g className="spin-slow" style={{ transformOrigin: "18px -38px" }}>
            <circle cx="18" cy="-38" r="9" {...fill} />
            {[0, 45, 90, 135].map((a) => (
              <line key={a} x1="18" y1="-51" x2="18" y2="-25" {...s} transform={`rotate(${a} 18 -38)`} />
            ))}
            <circle cx="18" cy="-38" r="4" fill="var(--land-2)" stroke="var(--ink)" strokeWidth="3" />
          </g>
        </g>
      );
    case "tower":
      return (
        <g>
          <path d="M-16 26 V-36 L0 -48 L16 -36 V26 Z" {...fill} />
          {[-24, -10, 4].map((y) => (
            <g key={y}>
              <rect x="-9" y={y} width="6" height="8" {...s} strokeWidth={2.4} />
              <rect x="3" y={y} width="6" height="8" {...s} strokeWidth={2.4} />
            </g>
          ))}
          <path d="M-30 26 V-8 H-16 M16 -14 H30 V26" {...s} />
        </g>
      );
    case "keep":
      return (
        <g>
          <path d="M-30 26 V-20 H-22 V-28 H-14 V-20 H-6 V-28 H6 V-20 H14 V-28 H22 V-20 H30 V26 Z" {...fill} />
          <path d="M-8 26 V8 A8 8 0 0 1 8 8 V26" {...s} />
          <path d="M0 -28 V-48 L16 -42 L0 -36" {...s} fill="var(--accent)" />
        </g>
      );
    case "forge":
      return (
        <g>
          <path d="M-30 -2 H22 Q30 -2 28 6 H8 L14 22 H-18 L-12 6 H-22 Q-30 6 -30 -2Z" {...fill} />
          <path className="flicker" d="M0 -14 C-10 -24 -2 -34 4 -44 C6 -34 16 -28 8 -14 Z" fill="var(--gold)" stroke="var(--ink)" strokeWidth={2.6} />
          <path d="M-14 -20 l-6 -6 M18 -22 l6 -7 M24 -10 l8 -2" {...s} strokeWidth={2.4} />
        </g>
      );
    case "city":
      return (
        <g>
          <path d="M-34 26 V-4 H-20 V-22 H-6 V-40 H8 V-14 H20 V-26 H34 V26 Z" {...fill} />
          <path d="M1 -40 V-54" {...s} />
          <circle className="blink" cx="1" cy="-57" r="3.4" fill="var(--accent)" />
          {[-12, 0, 12].map((y) => (
            <path key={y} d={`M-14 ${y} h3 M0 ${y - 16} h3 M26 ${y} h-3`} {...s} strokeWidth={2.4} />
          ))}
        </g>
      );
    case "lab":
      return (
        <g>
          <path d="M-8 -40 V-14 L-30 22 Q-32 28 -24 28 H24 Q32 28 30 22 L8 -14 V-40" {...fill} />
          <path d="M-14 -40 H14" {...s} />
          <path d="M-22 12 Q0 4 22 12 L28 24 H-28Z" fill="var(--accent)" opacity={0.85} />
          <circle className="bubble b1" cx="-4" cy="2" r="3.5" {...s} strokeWidth={2.2} />
          <circle className="bubble b2" cx="6" cy="-6" r="2.5" {...s} strokeWidth={2.2} />
        </g>
      );
    case "guild":
      return (
        <g>
          <path d="M-36 -14 L0 -40 L36 -14 Z" {...fill} />
          <path d="M-32 -14 H32 M-34 26 H34 M-30 20 H30" {...s} />
          {[-22, -8, 8, 22].map((x) => (
            <line key={x} x1={x} y1="-10" x2={x} y2="20" {...s} />
          ))}
        </g>
      );
    case "academy":
      return (
        <g>
          <path d="M-30 26 V0 Q-16 -6 0 2 Q16 -6 30 0 V26 Q16 20 0 28 Q-16 20 -30 26Z" {...fill} />
          <path d="M0 2 V28" {...s} />
          <path d="M-20 -26 V-14 Q0 -4 20 -14 V-26" {...fill} />
          <path d="M-38 -32 L0 -48 L38 -32 L0 -16Z" {...s} fill="var(--ink)" />
          <g className="tassel">
            <path d="M0 -32 L30 -26 V-8" {...s} stroke="var(--gold)" strokeWidth={3} />
            <circle cx="30" cy="-6" r="4" fill="var(--gold)" stroke="var(--ink)" strokeWidth={2} />
          </g>
        </g>
      );
    case "camp":
      return (
        <g>
          <path d="M-34 24 L-10 -30 L14 24 Z" {...fill} />
          <path d="M-10 -30 L-10 24 M-10 -30 L-16 -40 M-10 -30 L-4 -40" {...s} />
          <path d="M14 24 H36" {...s} />
          <path className="flicker" d="M26 20 C20 12 24 4 28 -4 C30 4 36 10 30 20Z" fill="var(--gold)" stroke="var(--ink)" strokeWidth={2.4} />
        </g>
      );
    case "lighthouse":
      return (
        <g>
          <g className="beam">
            <path d="M0 -38 L90 -66 L90 -10 Z" fill="url(#beam)" />
            <path d="M0 -38 L-90 -66 L-90 -10 Z" fill="url(#beamL)" />
          </g>
          <path d="M-14 28 L-9 -26 H9 L14 28 Z" {...fill} />
          <path d="M-12 4 H12 M-10 -12 H10" {...s} stroke="var(--accent)" strokeWidth={5} />
          <rect x="-8" y="-44" width="16" height="16" {...s} fill="var(--gold)" />
          <path d="M-12 -44 L0 -54 L12 -44Z" {...fill} />
        </g>
      );
  }
}
