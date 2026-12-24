import Image from "next/image";
import Link from "next/link";
import type { PublicService } from "@/lib/launch-rules";
import { cn } from "@/lib/utils";

export type FlushTile = { label: string; title: string; href: string; image: string; position?: string; /** Counted by the interaction counter when set. */ service?: PublicService };

/**
 * Image tiles flush side by side, edge to edge, as Visit Rwanda lays out its
 * highlights: a short line on what it is, the name, then the photograph.
 * Two across on phones, four on wide screens.
 */
export function FlushTiles({ tiles, className }: { tiles: readonly FlushTile[]; className?: string }) {
  return (
    <ul className={cn("grid grid-cols-2 gap-x-px bg-[var(--paper)]", tiles.length === 1 && "grid-cols-1", tiles.length === 3 && "max-sm:grid-cols-1 sm:grid-cols-3", tiles.length === 5 && "lg:grid-cols-5", (tiles.length === 4 || tiles.length > 5) && "lg:grid-cols-4", className)}>
      {tiles.map((tile) => (
        /* Two shared rows per line of tiles, so the photographs line up whatever length the names are. */
        <li key={tile.href} className="row-span-2 grid min-w-0 grid-cols-[minmax(0,1fr)] grid-rows-subgrid">
          <Link href={tile.href} data-service={tile.service} data-placement={tile.service ? "SERVICE_REQUEST" : undefined} className="group row-span-2 grid min-w-0 grid-cols-[minmax(0,1fr)] grid-rows-subgrid bg-[var(--paper)] focus-visible:outline-none">
            <span className="block self-end px-4 pb-4 pt-6 sm:px-8 sm:pb-5 sm:pt-2 lg:px-10">
              <span className="block text-xs font-semibold leading-tight text-[var(--ink-muted)] sm:text-sm">{tile.label}</span>
              <span className="mt-1 block font-display break-words text-[clamp(1.375rem,0.85rem+2.3vw,1.75rem)] font-light leading-none tracking-[-0.02em] text-[var(--ink)] underline-offset-[0.18em] group-hover:underline group-focus-visible:underline sm:text-[clamp(1.5rem,0.8rem+1.6vw,2.25rem)]">
                {tile.title}
              </span>
            </span>
            <span className="photo-open relative block aspect-[4/5] overflow-hidden bg-bone-200">
              <Image
                src={tile.image}
                alt=""
                fill
                sizes="(min-width: 1024px) 25vw, 50vw"
                className="object-cover transition-transform duration-[2s] ease-out group-hover:scale-[1.04]"
                style={tile.position ? { objectPosition: tile.position } : undefined}
              />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
