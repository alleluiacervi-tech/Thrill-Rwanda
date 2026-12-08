import Image from "next/image";
import { partners } from "@/lib/site";
import { cn } from "@/lib/utils";

/**
 * The businesses we work with: their logos in one ink colour, at one height,
 * sliding slowly and endlessly. Hover brings a logo to full strength and
 * pauses the slide; with reduced motion it stands still. The list is repeated
 * to fill the track, and the copies are hidden from screen readers.
 */
export function Partners({ className }: { className?: string }) {
  if (!partners.length) return null;
  const set = Array.from({ length: Math.max(2, Math.ceil(6 / partners.length)) }, () => partners).flat();

  return (
    <section aria-labelledby="partners-title" className={cn("border-t border-[var(--line)] py-12 sm:py-14", className)}>
      <h2 id="partners-title" className="text-center text-2xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-faint)]">
        Our partners
      </h2>
      <div
        className="partners-marquee relative mx-auto mt-8 max-w-5xl overflow-hidden"
        style={{ maskImage: "linear-gradient(90deg, transparent, #000 15%, #000 85%, transparent)" }}
      >
        <ul className="partners-track flex w-max items-center">
          {[0, 1].map((copy) =>
            set.map((partner, i) => {
              const hidden = copy === 1 || i >= partners.length;
              const mark = (
                <span
                  className={cn(
                    "flex items-center gap-3 opacity-70 transition-opacity duration-300 hover:opacity-100",
                    // Optical sizes: a bare symbol reads larger than a badge, a thin wordmark smaller.
                    partner.size === "sm" ? "h-10 sm:h-11" : partner.size === "md" ? "h-14 sm:h-16" : "h-16 sm:h-20",
                  )}
                >
                  <Image
                    src={partner.logo}
                    alt={hidden || !partner.wordmark ? "" : partner.name}
                    width={partner.width}
                    height={partner.height}
                    sizes="200px"
                    className="h-full w-auto"
                  />
                  {partner.wordmark ? null : (
                    <span className="font-display text-xl tracking-tight text-[var(--ink)] sm:text-2xl">{partner.name}</span>
                  )}
                </span>
              );
              return (
                <li key={`${copy}-${i}`} aria-hidden={hidden || undefined} className="shrink-0 px-8 sm:px-12">
                  {partner.url ? (
                    <a href={partner.url} target="_blank" rel="noopener" title={partner.what ?? partner.name} tabIndex={hidden ? -1 : undefined} className="block">
                      {mark}
                    </a>
                  ) : (
                    mark
                  )}
                </li>
              );
            }),
          )}
        </ul>
      </div>
    </section>
  );
}
