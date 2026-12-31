import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/ui/primitives";
import type { PublicService } from "@/lib/launch-rules";
import { cn } from "@/lib/utils";

export type FlushTile = { label: string; title: string; href: string; image: string; position?: string; /** Counted by the interaction counter when set. */ service?: PublicService };

/**
 * Photographs on the page grid, all one shape and one line, each with its name
 * and what it leads to underneath. Two across on phones, up to five on wide screens.
 */
export function FlushTiles({ tiles, className }: { tiles: readonly FlushTile[]; className?: string }) {
  return (
    <Container wide className={className}>
      <ul className={cn("grid gap-x-5 gap-y-10 sm:gap-x-6", tiles.length > 1 && "grid-cols-2", tiles.length === 3 && "max-sm:grid-cols-1 sm:grid-cols-3", tiles.length === 5 && "sm:grid-cols-3 lg:grid-cols-5", (tiles.length === 4 || tiles.length > 5) && "lg:grid-cols-4")}>
      {tiles.map((tile) => (
        <li key={tile.href} className="min-w-0">
          <Link href={tile.href} data-service={tile.service} data-placement={tile.service ? "SERVICE_REQUEST" : undefined} className="group block">
            <span className={cn("relative block overflow-hidden bg-bone-200", tiles.length < 4 ? "aspect-[4/3]" : "aspect-[4/5]")}>
              <Image
                src={tile.image}
                alt=""
                fill
                sizes="(min-width: 1024px) 33vw, 50vw"
                className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.03]"
                style={tile.position ? { objectPosition: tile.position } : undefined}
              />
            </span>
            <span className="mt-4 block break-words font-display text-subtitle text-[var(--ink)] underline-offset-[0.18em] group-hover:underline">{tile.title}</span>
            <span className="mt-1 block text-sm text-[var(--ink-muted)]">{tile.label}</span>
          </Link>
        </li>
      ))}
      </ul>
    </Container>
  );
}
