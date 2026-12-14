import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { PageHero, PageShell } from "@/components/layout/page-shell";
import { JsonLd } from "@/components/seo/json-ld";
import { ParkCollage } from "@/components/journey/park-cards";
import { Button } from "@/components/ui/button";
import { Container, Eyebrow } from "@/components/ui/primitives";
import { listTours } from "@/lib/catalogue";
import { fact, factDate, factValue } from "@/lib/facts";
import { parkPath, parks, PARKS_PATH, tripsInPark, type Park } from "@/lib/national-parks";
import { requirePublicService } from "@/lib/publication";
import { RELIEF_MAP } from "@/lib/rwanda-journey";
import { withSharing } from "@/lib/seo";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

export const metadata: Metadata = withSharing(
  {
    title: "Rwanda's national parks: Volcanoes, Akagera, Nyungwe and Gishwati-Mukura",
    description:
      "Rwanda's four national parks and what each is for: mountain gorillas in Volcanoes, the Big Five in Akagera, chimpanzees and the canopy walk in Nyungwe, and quiet forest in Gishwati-Mukura.",
    alternates: { canonical: PARKS_PATH },
  },
  "volcanoes",
);

/** Where the park sits in Rwanda: our relief map with its pin. */
function ParkMap({ park, large = false }: { park: Park; large?: boolean }) {
  return (
    <div
      className={cn("relative overflow-hidden rounded-[var(--radius-card)] bg-[#e9e5d8]", large ? "aspect-[4/3]" : "aspect-[1602/1414] w-40 sm:w-48")}
      aria-label={`Map of Rwanda showing where ${park.name} is`}
      role="img"
    >
      <div className="absolute inset-0 m-auto aspect-[1602/1414] max-h-full max-w-full">
        <Image src={RELIEF_MAP.src} alt="" fill sizes={large ? "(min-width: 1024px) 45vw, 100vw" : "200px"} className="object-contain" />
        {park.pins.map((pin) => (
          <span
            key={`${pin.x}-${pin.y}`}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
          >
            <span className="block size-3 rounded-full bg-sun-400 shadow-[0_0_0_3px_rgb(255_255_255/0.9),0_4px_12px_rgb(4_14_10/0.5)]" />
          </span>
        ))}
      </div>
    </div>
  );
}

export default async function NationalParksPage() {
  const mode = await requirePublicService("TRIP");
  const tours = await listTours();
  const ld = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Rwanda's national parks",
    itemListElement: parks.map((park, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": ["Park", "TouristAttraction"],
        name: park.name,
        description: park.intro,
        url: new URL(parkPath(park), site.url).toString(),
        address: { "@type": "PostalAddress", addressCountry: "RW" },
        ...(park.image ? { image: new URL(park.image, site.url).toString() } : {}),
      },
    })),
  };

  return (
    <PageShell overHero>
      <JsonLd data={ld} />
      <PageHero
        eyebrow="Where to go"
        title="Rwanda's national parks"
        lede="Four parks, each unlike the others: gorillas on the volcanoes, the Big Five on the savannah, chimpanzees in an ancient rainforest, and a quiet forest few visitors see."
        crumbs={[{ label: "Tours & Experiences", href: "/experiences" }, { label: "National parks" }]}
        image="/media/photos/virunga-volcano.jpg"
        imagePosition="center 40%"
        edge={false}
      />

      {/* Jump links: the four parks at a glance. */}
      <nav aria-label="The parks" className="border-b border-[var(--line)] bg-[var(--paper)]">
        <Container wide>
          <ul className="no-bar -mx-5 flex gap-2 overflow-x-auto px-5 py-4 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0">
            {parks.map((park) => (
              <li key={park.id} className="shrink-0">
                <a
                  href={`#${park.id}`}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--line-strong)] px-4 py-2 text-sm font-medium transition-colors hover:border-forest-700 hover:text-forest-800"
                >
                  <MapPin className="size-3.5 text-forest-700" aria-hidden />
                  {park.name.replace(" National Park", "")}
                </a>
              </li>
            ))}
          </ul>
        </Container>
      </nav>

      {parks.map((park, i) => (
        <section
          key={park.id}
          id={park.id}
          aria-labelledby={`${park.id}-title`}
          className={cn("scroll-mt-28 py-16 sm:py-24", i % 2 === 1 && "bg-bone-100")}
        >
          <Container wide className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <div className={cn(i % 2 === 1 && "lg:order-2")}>
              <ParkCollage park={park} priority={i === 0} />
            </div>

            <div>
              <Eyebrow>{park.region}</Eyebrow>
              <h2 id={`${park.id}-title`} className="mt-4 text-display-sm">
                {park.name}
              </h2>
              <p className="mt-2 font-display text-xl italic text-forest-800">{park.title}</p>
              <p className="mt-5 text-[1.0625rem] leading-relaxed">{park.intro}</p>
              <p className="mt-4 leading-relaxed text-[var(--ink-muted)]">{park.body}</p>
              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
                <Link href={parkPath(park)} className="inline-flex items-center gap-1 font-semibold text-forest-800 underline underline-offset-4">
                  Read the full story <ArrowRight className="size-4" aria-hidden />
                </Link>
                <TripsLink park={park} count={tripsInPark(park.id, tours).length} direct={mode === "DIRECT"} />
              </div>
              <ul className="mt-6 flex flex-wrap gap-2">
                {park.highlights.map((h) => (
                  <li key={h} className="rounded-full border border-[var(--line-strong)] px-3 py-1 text-sm">
                    {h}
                  </li>
                ))}
              </ul>
              <div className="mt-7 flex items-center gap-5">
                {park.image ? <ParkMap park={park} /> : null}
                <div>
                  <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-faint)]">Best for</p>
                  <p className="mt-1 font-medium">{park.bestFor}</p>
                  <ul className="mt-3 space-y-1.5">
                    {park.links.map((link) => (
                      <li key={link.href + link.label}>
                        <Link href={link.href} className="inline-flex items-center gap-1 text-sm font-semibold text-forest-800 underline underline-offset-4">
                          {link.label} <ArrowRight className="size-3.5" aria-hidden />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </Container>
        </section>
      ))}

      <ParkCosts />

      <section className="border-t border-[var(--line)] py-16 sm:py-20">
        <Container className="max-w-3xl text-center">
          <h2 className="text-display-sm">See more than one park</h2>
          <p className="mx-auto mt-4 max-w-xl text-[var(--ink-muted)]">
            Rwanda is small enough to link the parks in one trip: gorillas and the savannah, or the volcanoes, the lake and the
            forest. Our Kigali desk plans the route, the drives and the stays.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button href="/experiences">Plan a trip</Button>
            <Button href="/tours" variant="outline">
              See ready-made trips
            </Button>
          </div>
        </Container>
      </section>
    </PageShell>
  );
}

/** What each park charges, from the facts registry: a line is shown only while its figures are in date. */
function ParkCosts() {
  const now = new Date();
  const value = (key: string) => {
    const found = fact(key, now);
    return found ? factValue(found) : null;
  };
  const gorilla = value("gorilla-permit-standard");
  const akagera = [value("akagera-entry-citizen"), value("akagera-entry-international")];
  const nyungwe = [value("nyungwe-canopy-citizen"), value("nyungwe-canopy-international")];
  const checked = fact("akagera-entry-citizen", now)?.verifiedAt ?? fact("gorilla-permit-standard", now)?.verifiedAt;
  const lines = [
    gorilla
      ? {
          park: "Volcanoes",
          text: `A gorilla permit costs ${gorilla} for foreign visitors, with lower rates for residents and African citizens.`,
          href: "/guides/rwanda-gorilla-permit-price",
          label: "Gorilla permit prices",
        }
      : null,
    akagera[0] && akagera[1]
      ? {
          park: "Akagera",
          text: `Entry is ${akagera[0]} for Rwandan and EAC citizens and ${akagera[1]} for international visitors, for a day or a night.`,
          href: "/guides/akagera-national-park-entrance-fees",
          label: "Akagera entrance fees",
        }
      : null,
    nyungwe[0] && nyungwe[1]
      ? {
          park: "Nyungwe",
          text: `The canopy walk is ${nyungwe[0]} for Rwandan and EAC citizens and ${nyungwe[1]} for international visitors, plus park entry.`,
          href: "/guides/nyungwe-canopy-walk-and-chimpanzee-trekking-prices",
          label: "Nyungwe prices",
        }
      : null,
  ].flatMap((line) => (line ? [line] : []));
  if (!lines.length) return null;
  return (
    <section className="border-t border-[var(--line)] py-16 sm:py-20">
      <Container className="max-w-3xl">
        <h2 className="text-display-sm">What the parks charge</h2>
        <p className="mt-4 text-[var(--ink-muted)]">
          Park fees are set by the Rwanda Development Board and the parks, and are the same whoever you travel with.
          {checked ? ` Checked ${factDate(checked)} against their own price lists.` : ""}
        </p>
        <dl className="mt-8 space-y-6">
          {lines.map((line) => (
            <div key={line.park}>
              <dt className="font-display text-xl">{line.park}</dt>
              <dd className="mt-1 text-[var(--ink-muted)]">
                {line.text}{" "}
                <Link href={line.href} className="font-semibold text-forest-800 underline underline-offset-4">
                  {line.label}
                </Link>
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-8 text-sm text-[var(--ink-muted)]">
          Planning when to go?{" "}
          <Link href="/guides/best-time-to-visit-rwanda" className="underline underline-offset-4">Best time to visit Rwanda</Link> and{" "}
          <Link href="/guides/how-many-days-in-rwanda" className="underline underline-offset-4">How many days in Rwanda</Link>.
        </p>
      </Container>
    </section>
  );
}

/** How many trips go to this park, linking straight to them. */
function TripsLink({ park, count, direct }: { park: Park; count: number; direct: boolean }) {
  if (!count) return null;
  return (
    <Link
      href={`${parkPath(park)}#trips`}
      className="inline-flex items-center gap-2 rounded-full bg-sun-500 px-4 py-2 text-sm font-semibold text-forest-950 transition-colors hover:bg-sun-300"
    >
      {count === 1 ? "1 trip" : `${count} trips`} to {direct ? "book" : "plan"} <ArrowRight className="size-4" aria-hidden />
    </Link>
  );
}
