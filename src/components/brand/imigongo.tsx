import { cn } from "@/lib/utils";

/**
 * Imigongo: the relief art of Nyakarambi, in eastern Rwanda. Panels are
 * shaped by hand into raised ridges, then painted in black, white and red
 * earth: zigzags, nested lozenges, spirals. This is its small, flat form; the panel
 * in relief is imigongo-relief.tsx. Never a texture over photographs.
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
