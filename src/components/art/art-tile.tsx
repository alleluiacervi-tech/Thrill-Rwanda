import Image from "next/image";
import Link from "next/link";
import { Money } from "@/components/currency/local-price";
import { ART_STATUS, artPath, type ArtPieceView } from "@/lib/art";
import { cn } from "@/lib/utils";

/** The price line of a piece: its price, "Price on request", or that it is sold. */
export function ArtPrice({ piece, className }: { piece: Pick<ArtPieceView, "priceRwf" | "status">; className?: string }) {
  if (piece.status === "SOLD") return <span className={className}>{ART_STATUS.SOLD}</span>;
  return (
    <span className={className}>
      {piece.priceRwf ? <Money minor={piece.priceRwf} currency="RWF" /> : "Price on request"}
      {piece.status === "TO_ORDER" ? ", made to order" : ""}
    </span>
  );
}

/** One piece on the wall: the work itself, then a small label under it, as in a gallery. */
export function ArtTile({ piece, priority }: { piece: ArtPieceView; priority?: boolean }) {
  return (
    <Link href={artPath(piece.slug)} className="group block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lake-600">
      <span className="relative block aspect-[4/5] overflow-hidden bg-[#efeade]">
        <Image
          src={piece.images[0]!}
          alt={piece.alt}
          fill
          priority={priority}
          sizes="(min-width: 1024px) 24vw, 46vw"
          className={cn("object-cover transition-[scale] duration-700 ease-[var(--ease-out-quint)] group-hover:scale-[1.03]", piece.status === "SOLD" && "opacity-70")}
        />
      </span>
      <span className="mt-3.5 block font-display text-lg leading-snug underline-offset-4 group-hover:underline sm:text-xl">{piece.title}</span>
      {piece.maker ? <span className="mt-0.5 block text-sm text-[var(--ink-muted)]">{piece.maker}</span> : null}
      <ArtPrice piece={piece} className="mt-1 block text-sm text-[var(--ink-muted)]" />
    </Link>
  );
}
