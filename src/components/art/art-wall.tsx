"use client";

import * as React from "react";
import { ArtTile } from "@/components/art/art-tile";
import { ART_KINDS, type ArtPieceView } from "@/lib/art";
import { cn } from "@/lib/utils";

/** Every piece, with a choice of kind. Only kinds that have a piece are offered. */
export function ArtWall({ pieces }: { pieces: ArtPieceView[] }) {
  const [kind, setKind] = React.useState("");
  const kinds = ART_KINDS.filter((k) => pieces.some((p) => p.kind === k.id));
  const shown = kind ? pieces.filter((p) => p.kind === kind) : pieces;
  const choice = "inline-flex min-h-11 items-center border-b-2 text-[0.9375rem] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lake-600";
  return (
    <>
      {kinds.length > 1 ? (
        <div role="group" aria-label="Kind of work" className="no-bar -mx-5 flex gap-7 overflow-x-auto px-5 [&>button]:shrink-0">
          {[{ id: "", label: "All" }, ...kinds].map((k) => (
            <button
              key={k.id}
              type="button"
              aria-pressed={kind === k.id}
              onClick={() => setKind(k.id)}
              className={cn(choice, kind === k.id ? "border-[var(--ink)] text-[var(--ink)]" : "border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]")}
            >
              {k.label}
            </button>
          ))}
        </div>
      ) : null}
      <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-8 sm:gap-y-14 lg:grid-cols-3 xl:grid-cols-4" aria-live="polite">
        {shown.map((piece, i) => (
          <li key={piece.slug}>
            <ArtTile piece={piece} priority={i < 2} />
          </li>
        ))}
      </ul>
    </>
  );
}
