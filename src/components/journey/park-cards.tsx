import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container, Eyebrow, SectionHead } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { parkPath, parks, PARKS_PATH, type Park } from "@/lib/national-parks";
import { RELIEF_MAP } from "@/lib/rwanda-journey";
import { cn } from "@/lib/utils";

/*
 * The national parks in the Tembera i Wacu language: photographs pinned at
 * slight angles like prints on a wall, with a ticket stub naming what the
 * park is for. Decorative frames carry empty alt text; the words beside them
 * say what they show.
 */

const frame = "absolute overflow-hidden rounded-[1.25rem] shadow-[0_26px_50px_-26px_rgb(4_14_10/0.85)] ring-1 ring-black/10";

/** The park's main photograph (or its place on our relief map), with two smaller prints pinned beside it. */
export function ParkCollage({ park, priority = false, className }: { park: Park; priority?: boolean; className?: string }) {
  const [first, second] = park.gallery;
  return (
    <div aria-hidden className={cn("relative mx-auto aspect-[5/4] w-full max-w-[36rem]", className)}>
      <div className={cn(frame, "left-0 top-0 h-[78%] w-[80%] -rotate-[2deg] bg-[#e9e5d8]")}>
        {park.image ? (
          <Image src={park.image} alt="" fill priority={priority} sizes="(min-width: 1024px) 34vw, 80vw" className="object-cover" />
        ) : (
          <>
            <Image src={RELIEF_MAP.src} alt="" fill priority={priority} sizes="(min-width: 1024px) 34vw, 80vw" className="object-contain p-3" />
            {park.pins.map((pin) => (
              <span
                key={`${pin.x}-${pin.y}`}
                className="absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sun-400 shadow-[0_0_0_3px_rgb(255_255_255/0.9)]"
                style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
              />
            ))}
          </>
        )}
      </div>
      {first ? (
        <div className={cn(frame, "right-0 top-[6%] h-[38%] w-[34%] rotate-[5deg] ring-4 ring-[var(--paper)]")}>
          <Image src={first.src} alt="" fill sizes="(min-width: 1024px) 14vw, 34vw" className="object-cover" />
        </div>
      ) : null}
      {second ? (
        <div className={cn(frame, "bottom-[2%] right-[6%] h-[36%] w-[38%] -rotate-[3deg] ring-4 ring-[var(--paper)]")}>
          <Image src={second.src} alt="" fill sizes="(min-width: 1024px) 15vw, 38vw" className="object-cover" />
        </div>
      ) : null}
      {/* The stub: what the park is for, at a glance. */}
      <div className="absolute -bottom-2 left-[6%] w-[13rem] rotate-[-2.5deg] rounded-2xl bg-sun-500 p-3.5 text-forest-950 shadow-[0_22px_44px_-20px_rgb(4_14_10/0.85)]">
        <p className="text-2xs font-bold uppercase tracking-[0.18em]">{park.name.replace(" National Park", "")}</p>
        <div className="mt-2 border-t border-dashed border-forest-950/40 pt-2 text-[0.6875rem] font-semibold uppercase leading-snug tracking-[0.1em] text-forest-950/80">
          {park.stub}
        </div>
      </div>
    </div>
  );
}

/** One park as a card: photograph with a pinned print, name, promise, link to its story. */
function ParkCard({ park }: { park: Park }) {
  const print = park.gallery[0];
  return (
    <Link href={parkPath(park)} className="group block">
      <div className="relative">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-card)] bg-[#e9e5d8]">
          {park.image ? (
            <Image
              src={park.image}
              alt={park.imageAlt ?? park.name}
              fill
              sizes="(min-width: 1024px) 24vw, (min-width: 640px) 45vw, 90vw"
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
            />
          ) : (
            <div className="absolute inset-3">
              <div className="relative mx-auto aspect-[1602/1414] h-full">
                <Image src={RELIEF_MAP.src} alt={`Map of Rwanda showing ${park.name}`} fill sizes="(min-width: 1024px) 24vw, 90vw" className="object-contain" />
                {park.pins.map((pin) => (
                  <span
                    key={`${pin.x}-${pin.y}`}
                    aria-hidden
                    className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sun-400 shadow-[0_0_0_3px_rgb(255_255_255/0.9)]"
                    style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                  />
                ))}
              </div>
            </div>
          )}
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-forest-950/60 to-transparent" />
          <span className="absolute bottom-3 left-3 rounded-full bg-sun-400 px-2.5 py-1 text-2xs font-bold uppercase tracking-[0.14em] text-forest-950">
            {park.stub.split(" · ")[0]}
          </span>
        </div>
        {print ? (
          <div
            aria-hidden
            className="absolute -right-2 -top-4 h-24 w-20 rotate-[6deg] overflow-hidden rounded-xl shadow-[0_18px_36px_-18px_rgb(4_14_10/0.8)] ring-4 ring-[var(--paper)] transition-transform duration-500 group-hover:rotate-[2deg] sm:h-28 sm:w-24"
          >
            <Image src={print.src} alt="" fill sizes="96px" className="object-cover" />
          </div>
        ) : null}
      </div>
      <p className="mt-4 text-2xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-faint)]">{park.region.split(" · ")[0]}</p>
      <h3 className="mt-1.5 font-display text-2xl leading-tight">{park.name}</h3>
      <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-[var(--ink-muted)]">{park.title}</p>
      <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-forest-800">
        Read the story <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
      </span>
    </Link>
  );
}

const PARKS_LEDE =
  "Gorillas on the volcanoes, the Big Five on the savannah, chimpanzees in an ancient rainforest, and a quiet forest few visitors see. Each has its own story.";

/** The four parks as a band: one click from here to each park's story. */
export function ParksBand({ tone = "chapter" }: { tone?: "chapter" | "home" }) {
  const home = tone === "home";
  return (
    <section className={cn("relative overflow-hidden", home ? "bg-white py-20 sm:py-24" : "bg-bone-100 py-20 sm:py-28")}>
      {home ? null : <div aria-hidden className="contours absolute inset-0 opacity-[0.05]" />}
      <Container wide className="relative">
        {home ? (
          <SectionHead
            eyebrow="Four national parks"
            title={
              <>
                Rwanda&apos;s <em className="text-forest-700">wild places</em>
              </>
            }
            lede={PARKS_LEDE}
            action={
              <Button href={PARKS_PATH} variant="outline">
                All four parks
                <ArrowRight className="size-4" aria-hidden />
              </Button>
            }
          />
        ) : (
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <Eyebrow>Four national parks</Eyebrow>
              <h2 className="mt-4 font-display text-[clamp(2.5rem,1.4rem+4vw,4.75rem)] leading-[0.95] tracking-[-0.025em]">
                Rwanda&apos;s <em className="text-forest-700">wild places</em>
              </h2>
              <p className="mt-5 text-lg leading-relaxed text-[var(--ink-muted)]">{PARKS_LEDE}</p>
            </div>
            <Button href={PARKS_PATH} variant="outline">
              All four parks
              <ArrowRight className="size-4" aria-hidden />
            </Button>
          </div>
        )}
        {/* On the homepage, phones swipe the four parks the way they swipe the trips. */}
        <ul
          className={cn(
            home
              ? "no-bar -mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 pt-5 sm:-mx-8 sm:px-8 sm:pt-6 lg:mx-0 lg:mt-12 lg:grid lg:grid-cols-4 lg:gap-x-6 lg:gap-y-14 lg:overflow-visible lg:px-0 lg:pb-1 lg:pt-5"
              : "mt-14 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-4",
          )}
        >
          {parks.map((park) => (
            <li
              key={park.id}
              className={home ? "w-[78vw] max-w-[22rem] shrink-0 snap-start pr-3 pt-5 sm:w-[44vw] lg:w-auto lg:max-w-none lg:pr-0 lg:pt-4" : undefined}
            >
              <ParkCard park={park} />
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
