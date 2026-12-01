/** Hand-made 12×12 pixel-art icons, rendered as crisp SVG rects. */

const PAL: Record<string, string> = {
  k: "#2b1a0e", // outline
  g: "#b07a2a", // gold shade
  y: "#f2c14e", // gold
  w: "#f6ecd2", // paper light
  p: "#e2c98f", // parchment
  r: "#a8392a", // red
  o: "#e8763a", // orange
  b: "#7a4a26", // wood
  u: "#4f7fb8", // blue
  e: "#5f8a4a", // green
  s: "#9a9a9a", // steel
};

const ICONS: Record<string, string[]> = {
  book: [
    "............", ".kkkk..kkkk.", "kwwwwkkwwwwk", "kwppwkkwppwk", "kwwwwkkwwwwk", "kwppwkkwppwk",
    "kwwwwkkwwwwk", "kwppwkkwppwk", "kwwwwkkwwwwk", "krrrrkkrrrrk", ".kkkkkkkkkk.", "............",
  ],
  shield: [
    "..kkkkkkkk..", ".kggggggggk.", ".kgrrrrrrgk.", ".kgrryyrrgk.", ".kgryyyyrgk.", ".kgrryyrrgk.",
    ".kgrryyrrgk.", "..kgrrrrgk..", "..kggrrggk..", "...kggggk...", "....kggk....", ".....kk.....",
  ],
  flame: [
    "......k.....", ".....kok....", "....koook...", "...koyyook..", "..koyyyyok..", "..koyywyok..",
    "..koywwyok..", "..koyyyyok..", "...koyyok...", "..kbbbbbbk..", ".kbbkbbkbbk.", "............",
  ],
  map: [
    "............", ".kkkkkkkkkk.", ".kppeeppppk.", ".kpeeepprpk.", ".kppeppprrk.", ".kpppprrppk.",
    ".kpprrpppuk.", ".kprppppuuk.", ".kprpppuuuk.", ".kppppppppk.", ".kkkkkkkkkk.", "............",
  ],
  trophy: [
    "............", ".kkkkkkkkkk.", "kkyyyyyyyykk", "kgkyyyyyykgk", "kgkyyyyyykgk", ".kkgyyyygkk.",
    "...kgyygk...", "....kggk....", ".....kk.....", "....kggk....", "..kkbbbbkk..", "..kkkkkkkk..",
  ],
  quill: [
    "..........kk", ".........kwk", "........kwwk", ".......kwwk.", "......kwwk..", ".....kwwk...",
    "....kwwk....", "...kwwk.....", "..kgwk......", "..kgk.......", ".kk.........", "k...........",
  ],
  letter: [
    "............", "............", "kkkkkkkkkkkk", "kwkwwwwwwkwk", "kwwkwwwwkwwk", "kwwwkwwkwwwk",
    "kwwwwkrkwwwk", "kwwwwrrrwwwk", "kwwwwwrwwwwk", "kwwwwwwwwwwk", "kkkkkkkkkkkk", "............",
  ],
  scroll: [
    "............", ".kkkkkkkkkk.", "kpkppppppppk", ".kpkkkkkkppk", ".kppppppppk.", ".kpkkkkkkpk.",
    ".kppppppppk.", ".kpkkkkppppk", ".kppppppppk.", ".kppppppppk.", "kkkkkkkkkkk.", "............",
  ],
  coin: [
    "....kkkk....", "..kkggggkk..", ".kggyyyyggk.", ".kgyyggyygk.", "kgyygyygyygk", "kgyygyyyyygk",
    "kgyyyggyyygk", "kgyyyyygyygk", ".kgyyggyygk.", ".kggyyyyggk.", "..kkggggkk..", "....kkkk....",
  ],
  gem: [
    "............", "...kkkkkk...", "..kuuwuuuk..", ".kuuwuuuuuk.", "kkkkkkkkkkkk", ".kuuuuuuuuk.",
    "..kuuuuuuk..", "...kuuuuk...", "....kuuk....", ".....kk.....", "............", "............",
  ],
  mug: [
    "............", "..w.w.w.....", "...w.w.w....", "............", ".kkkkkkkk...", ".kbbbbbbkkk.",
    ".kwwwwwwkwk.", ".kwppwwwkwk.", ".kwppwwwkkk.", ".kwwwwwwk...", "..kkkkkk....", "............",
  ],
  heart: [
    "............", ".kkk..kkk...", "krrrkkrrrk..", "krwrrrrrrrk.", "krrrrrrrrrk.", "krrrrrrrrrk.",
    ".krrrrrrrk..", "..krrrrrk...", "...krrrk....", "....krk.....", ".....k......", "............",
  ],
  close: [
    "............", ".kk......kk.", ".kgk....kgk.", "..kgk..kgk..", "...kgkkgk...", "....kggk....",
    "....kggk....", "...kgkkgk...", "..kgk..kgk..", ".kgk....kgk.", ".kk......kk.", "............",
  ],
};

export type PixelIconName = keyof typeof ICONS;

export function PixelIcon({ name, size = 24, className }: { name: string; size?: number; className?: string }) {
  const rows = ICONS[name] ?? ICONS.scroll;
  const rects: React.ReactNode[] = [];
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c !== ".") rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={PAL[c]} />);
    }),
  );
  return (
    <svg className={`picon ${className ?? ""}`} viewBox="0 0 12 12" width={size} height={size} shapeRendering="crispEdges" aria-hidden>
      {rects}
    </svg>
  );
}
