import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { JourneyIcon } from "@/components/journey/icons";
import { Button } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/primitives";
import { TEMBERA, journeyImages } from "@/lib/journeys";

/** What one Tembera booking covers. Shared by the band and the campaign page. */
export const temberaIncludes = [
  { icon: "bus", label: "Transport", body: "From Kigali and back, together" },
  { icon: "utensils", label: "Meals", body: "Every table along the way" },
  { icon: "bed", label: "Stays", body: "Your nights, already arranged" },
  { icon: "compass", label: "A guide", body: "Someone who knows the road" },
  { icon: "ticket", label: "Entries", body: "Parks and activities on the plan" },
] as const;

/**
 * The campaign, as a band: the name set large and what one booking covers,
 * beside one photograph flush to the edge. Used on the
 * homepage and the experiences hub. `children` is the slot for live editions.
 */
export function TemberaBand({ children }: { children?: React.ReactNode }) {
  return (
    <section className="on-dark grid bg-forest-950 lg:grid-cols-[1fr_1fr]">
      <div className="px-6 py-20 sm:px-14 sm:py-24 lg:px-20 lg:py-28">
          <Eyebrow>All-inclusive editions</Eyebrow>
          <h2
            lang="rw"
            className="mt-4 font-display text-[clamp(3rem,1.6rem+6vw,6.5rem)] leading-[0.92] tracking-[-0.03em] text-white"
          >
            Tembera
            <span className="block">i Wacu</span>
          </h2>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-forest-100/85">
            &ldquo;{TEMBERA.meaning}.&rdquo; Three group trips, 3, 5 or 10
            days, each at one fixed price. See the country together, with
            everything already taken care of.
          </p>

          <ul className="mt-9 grid max-w-xl grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
            {temberaIncludes.map((item) => (
              <li key={item.label} className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10 text-sun-400 ring-1 ring-white/15">
                  <JourneyIcon name={item.icon} className="size-[1.125rem]" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-white">
                    {item.label}
                  </span>
                  <span className="block text-xs leading-snug text-forest-200/75">
                    {item.body}
                  </span>
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-10 flex flex-wrap gap-3">
            <Button
              href={TEMBERA.href}
              variant="accent"
              size="lg"
              data-service="TRIP"
              data-placement="HOME_SERVICES"
            >
              See the three trips
              <ArrowRight className="size-4" aria-hidden />
            </Button>
          </div>
          {children}
        </div>

      {/* One photograph, flush to the edge: the Intore dancers of Nyanza. */}
      <div className="photo-open relative min-h-[22rem] overflow-hidden sm:min-h-[30rem]">
        <Image src={journeyImages.tembera} alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
      </div>
    </section>
  );
}
