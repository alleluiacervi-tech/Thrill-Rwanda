import type { Metadata } from "next";
import Link from "next/link";
import { PageHero, PageShell } from "@/components/layout/page-shell";
import { JsonLd } from "@/components/seo/json-ld";
import { ParkMap } from "@/components/journey/park-map";
import { Answers, Half } from "@/components/journey/sections";
import { Button } from "@/components/ui/button";
import { listTours } from "@/lib/catalogue";
import { fact, factDate, factValue } from "@/lib/facts";
import { parkPath, parks, PARKS_PATH, tripsInPark } from "@/lib/national-parks";
import { requirePublicService } from "@/lib/publication";
import { withSharing } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata: Metadata = withSharing(
  {
    title: "Rwanda's national parks: Volcanoes, Akagera, Nyungwe and Gishwati-Mukura",
    description:
      "Rwanda's four national parks and what each is for: mountain gorillas in Volcanoes, the Big Five in Akagera, chimpanzees and the canopy walk in Nyungwe, and quiet forest in Gishwati-Mukura.",
    alternates: { canonical: PARKS_PATH },
  },
  "volcanoes",
);

export default async function NationalParksPage() {
  await requirePublicService("TRIP");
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
        title="Rwanda's national parks"
        lede="Gorillas on the volcanoes, the Big Five on the savannah, chimpanzees in an old rainforest, and a quiet forest few visitors see."
        crumbs={[{ label: "Experiences", href: "/experiences" }, { label: "National parks" }]}
        image="/media/photos/virunga-volcano.jpg"
        imagePosition="center 40%"
      />

      {parks.map((park, i) => {
        const trips = tripsInPark(park.id, tours).length;
        return (
          <Half
            key={park.id}
            id={park.id}
            title={park.name.replace(" National Park", "")}
            image={park.image}
            imageAlt={park.imageAlt}
            media={<ParkMap park={park} className="absolute inset-0" />}
            flip={i % 2 === 1}
          >
            <p className="mt-3 text-[var(--ink-muted)]">{park.region}</p>
            <p className="mt-6 max-w-xl text-[1.125rem] leading-relaxed">{park.intro}</p>
            <dl className="mt-8 max-w-xl border-t border-[var(--line-strong)]">
              {[
                ["What you see and do", park.highlights.map((h, n) => (n && !/^(Dian|Lake)/.test(h) ? h.charAt(0).toLowerCase() + h.slice(1) : h)).join(", ")],
                ["Good for", park.bestFor],
              ].map(([term, text]) => (
                <div key={term} className="grid gap-1 border-b border-[var(--line-strong)] py-4 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6">
                  <dt className="font-semibold">{term}</dt>
                  <dd className="text-[var(--ink-muted)]">{text}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Button href={parkPath(park)} variant="outline">About {park.name.replace(" National Park", "")}</Button>
              {trips ? (
                <Link href={`${parkPath(park)}#trips`} className="font-semibold underline underline-offset-4">
                  {trips === 1 ? "1 trip goes here" : `${trips} trips go here`}
                </Link>
              ) : null}
            </div>
          </Half>
        );
      })}

      <ParkCosts />

      <Half title="See more than one" image="/media/photos/lake-kivu-islands.jpeg" imageAlt="Islands on Lake Kivu">
        <p className="mt-6 max-w-lg text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">
          Rwanda is small. Gorillas and the savannah fit in one trip, or the volcanoes, the lake and the forest. We plan the route, the
          drives and where you sleep.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button href="/enquire" variant="accent">Plan a trip</Button>
          <Button href="/tours" variant="outline">See the trips</Button>
        </div>
      </Half>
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
    <Answers
      tone="mist"
      title="What the parks charge"
      lede={`The Rwanda Development Board and the parks set the fees. They are the same whoever you travel with.${checked ? ` We last checked them on ${factDate(checked)}.` : ""}`}
      items={lines.map((line) => ({
        title: line.park,
        body: (
          <>
            {line.text}{" "}
            <Link href={line.href} className="underline underline-offset-4">{line.label}</Link>
          </>
        ),
      }))}
    >
      <p className="mt-8 text-[var(--ink-muted)]">
        Still choosing dates? Read{" "}
        <Link href="/guides/best-time-to-visit-rwanda" className="underline underline-offset-4">the best time to visit</Link> and{" "}
        <Link href="/guides/how-many-days-in-rwanda" className="underline underline-offset-4">how many days you need</Link>.
      </p>
    </Answers>
  );
}
