import Image from "next/image";
import { Container } from "@/components/ui/primitives";
import { partners } from "@/lib/site";
import { cn } from "@/lib/utils";

/**
 * The businesses we work with, as a slow, endless slide of logos on equal
 * tiles. It pauses on hover, fades at both edges, and stands still for
 * visitors who ask for less motion. The list is repeated to fill the track;
 * the copies are hidden from screen readers.
 */
export function Partners({ className }: { className?: string }) {
  if (!partners.length) return null;
  // Enough copies to span wide screens, doubled so the loop is seamless.
  const set = Array.from({ length: Math.max(2, Math.ceil(8 / partners.length)) }, () => partners).flat();

  return (
    <section aria-labelledby="partners-title" className={cn("border-t border-[var(--line)] py-14 sm:py-16", className)}>
      <Container wide>
        <h2 id="partners-title" className="text-center text-2xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-faint)]">
          Our partners
        </h2>
      </Container>
      <div
        className="partners-marquee group relative mt-8 overflow-hidden"
        style={{ maskImage: "linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)" }}
      >
        <ul className="partners-track flex w-max">
          {[0, 1].map((copy) =>
            set.map((partner, i) => {
              const hidden = copy === 1 || i >= partners.length;
              const logo = (
                <Image
                  src={partner.logo}
                  alt={hidden ? "" : partner.name}
                  width={160}
                  height={160}
                  sizes="160px"
                  className="mx-auto size-24 rounded-2xl object-cover shadow-[0_8px_24px_-16px_rgb(4_14_10/0.45)] ring-1 ring-[var(--line)] sm:size-32"
                />
              );
              return (
                <li key={`${copy}-${i}`} aria-hidden={hidden || undefined} className="w-28 shrink-0 pr-5 text-center sm:w-44 sm:pr-8">
                  {partner.url ? (
                    <a href={partner.url} target="_blank" rel="noopener" title={partner.what ?? partner.name} tabIndex={hidden ? -1 : undefined} className="block">
                      {logo}
                    </a>
                  ) : (
                    logo
                  )}
                  <p className="mt-3 text-sm font-semibold leading-tight">{partner.name}</p>
                  {partner.what ? <p className="mt-1 hidden text-xs leading-snug text-[var(--ink-faint)] sm:block">{partner.what}</p> : null}
                </li>
              );
            }),
          )}
        </ul>
      </div>
    </section>
  );
}
