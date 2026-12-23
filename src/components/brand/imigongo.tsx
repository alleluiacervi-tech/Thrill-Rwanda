import { cn } from "@/lib/utils";

/**
 * Imigongo: the relief art of Nyakarambi, in eastern Rwanda. Panels are
 * shaped by hand into raised ridges, then painted in black, white and red
 * earth: zigzags, nested lozenges, spirals. Drawn here as flat geometry in
 * those three colours, never as a texture over photographs.
 */

export const IMIGONGO = {
  black: "#1d1915",
  white: "#f6f3ee",
  red: "#9b3a20",
} as const;

/**
 * A seam of Imigongo peaks: white triangles on black with a red heart, the
 * width of the screen. Closes the homepage film and opens the page below it.
 */
export function ImigongoSeam({ className }: { className?: string }) {
  return (
    <svg aria-hidden className={cn("block h-4 w-full sm:h-5", className)} preserveAspectRatio="none">
      <defs>
        <pattern id="imigongo-seam" width="28" height="20" patternUnits="userSpaceOnUse">
          <rect width="28" height="20" fill={IMIGONGO.black} />
          <path d="M0 20 14 2l14 18Z" fill={IMIGONGO.white} />
          <path d="M7 20 14 11l7 9Z" fill={IMIGONGO.red} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#imigongo-seam)" />
    </svg>
  );
}

/* ----------------------------------------------------------------- panel */

const W = 600;
const H = 780;

/** Nested lozenges centred on (cx, cy): rings alternating white and black, a red heart. */
function lozenge(cx: number, cy: number, rx: number, ry: number, rings: number, key: string, invert = false) {
  const out = [];
  for (let i = 0; i < rings; i++) {
    const k = 1 - i / rings;
    const x = rx * k;
    const y = ry * k;
    const heart = i === rings - 1;
    const fill = heart ? IMIGONGO.red : (i % 2 === 0) !== invert ? IMIGONGO.white : IMIGONGO.black;
    out.push(
      <path
        key={`${key}-${i}`}
        d={`M${cx} ${cy - y}L${cx + x} ${cy}L${cx} ${cy + y}L${cx - x} ${cy}Z`}
        fill={fill}
        // The ridge: a thin shadow on each raised edge, as the relief catches light.
        stroke="rgb(0 0 0 / 0.28)"
        strokeWidth="1"
      />,
    );
  }
  return out;
}

/** A band of zigzags between y0 and y1: stacked chevron stripes. */
function zigzag(y0: number, y1: number, stripes: number, teeth: number, key: string) {
  const out = [];
  const step = (y1 - y0) / stripes;
  const tooth = W / teeth;
  for (let s = 0; s < stripes; s++) {
    const top = y0 + s * step;
    let d = `M0 ${top + step}`;
    for (let t = 0; t < teeth; t++) {
      d += `L${t * tooth + tooth / 2} ${top}L${(t + 1) * tooth} ${top + step}`;
    }
    d += `L${W} ${top + step * 2}L0 ${top + step * 2}Z`;
    out.push(
      <path
        key={`${key}-${s}`}
        d={d}
        fill={s % 3 === 2 ? IMIGONGO.red : s % 2 === 0 ? IMIGONGO.white : IMIGONGO.black}
        stroke="rgb(0 0 0 / 0.25)"
        strokeWidth="1"
      />,
    );
  }
  return out;
}

/**
 * A full Imigongo panel: zigzag bands top and bottom, a field of nested
 * lozenges between. Deterministic: it draws the same every time.
 */
export function ImigongoPanel({ className, title = "Imigongo pattern in black, white and red" }: { className?: string; title?: string }) {
  const field: React.ReactNode[] = [];
  const cols = 3;
  const rows = 4;
  const top = 170;
  const bottom = H - 170;
  const cw = W / cols;
  const rh = (bottom - top) / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = cw * c + cw / 2;
      const cy = top + rh * r + rh / 2;
      field.push(...lozenge(cx, cy, cw / 2, rh / 2, 6, `l-${r}-${c}`, (r + c) % 2 === 1));
    }
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} className={cn("block h-full w-full", className)} preserveAspectRatio="xMidYMid slice">
      <rect width={W} height={H} fill={IMIGONGO.black} />
      {zigzag(0, 150, 6, 8, "top")}
      <rect y="150" width={W} height="20" fill={IMIGONGO.black} />
      {field}
      <rect y={bottom} width={W} height="20" fill={IMIGONGO.black} />
      <g transform={`translate(0 ${H}) scale(1 -1)`}>{zigzag(0, 150, 6, 8, "bottom")}</g>
    </svg>
  );
}
