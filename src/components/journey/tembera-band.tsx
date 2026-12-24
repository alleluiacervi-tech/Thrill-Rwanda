import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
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
    <section className="on-dark grid grid-cols-[minmax(0,1fr)] bg-[#3b1c10] lg:grid-cols-2">
      <div className="px-6 py-20 sm:px-14 sm:py-24 lg:px-20 lg:py-28">
          <h2
            lang="rw"
            className="font-display text-[clamp(3rem,1.6rem+6vw,6.5rem)] leading-[0.98] tracking-[-0.015em] text-white"
          >
            Tembera
            <span className="block">i Wacu</span>
          </h2>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-white/85">
            &ldquo;{TEMBERA.meaning}.&rdquo; Three group trips, 3, 5 or 10
            days, each at one fixed price. See the country together, with
            everything already taken care of.
          </p>

          <ul className="mt-9 grid max-w-xl grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
            {temberaIncludes.map((item) => (
              <li key={item.label}>
                <span>
                  <span className="block text-sm font-semibold text-white">
                    {item.label}
                  </span>
                  <span className="block text-sm leading-snug text-white/80">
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
