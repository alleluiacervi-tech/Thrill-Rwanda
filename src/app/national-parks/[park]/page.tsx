import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import { Breadcrumbs, PageShell } from "@/components/layout/page-shell";
import { JsonLd } from "@/components/seo/json-ld";
import { Button } from "@/components/ui/button";
import { Container, Eyebrow } from "@/components/ui/primitives";
import { factDate } from "@/lib/facts";
import { parkPath, parks, PARKS_PATH } from "@/lib/national-parks";
import { requirePublicService } from "@/lib/publication";
import { RELIEF_MAP } from "@/lib/rwanda-journey";
import { withSharing } from "@/lib/seo";
import { site } from "@/lib/site";

/**
 * One national park, told as a story: the landscape, what you will see and
 * do, the figures as the tourism board gives them, and what to know before
 * going, with the trips that go there.
 */

export function generateStaticParams() {
  return parks.map((park) => ({ park: park.id }));
}

const find = (id: string) => parks.find((park) => park.id === id);

export async function generateMetadata({ params }: { params: Promise<{ park: string }> }): Promise<Metadata> {
  const park = find((await params).park);
  if (!park) return {};
  return withSharing(
    {
      title: `${park.name}: ${park.title.charAt(0).toLowerCase()}${park.title.slice(1)}`,
      description: `${park.intro} ${park.bestFor}`,
      alternates: { canonical: parkPath(park) },
    },
    park.id === "akagera" ? "film" : "volcanoes",
  );
}

export default async function ParkPage({ params }: { params: Promise<{ park: string }> }) {
  await requirePublicService("TRIP");
  const park = find((await params).park);
  if (!park) notFound();
  const others = parks.filter((p) => p.id !== park.id);
  const url = new URL(parkPath(park), site.url).toString();

  return (
    <PageShell>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": ["Park", "TouristAttraction"],
          name: park.name,
          description: park.intro,
          url,
          address: { "@type": "PostalAddress", addressCountry: "RW" },
          ...(park.image ? { image: new URL(park.image, site.url).toString() } : {}),
          touristType: park.highlights,
          isAccessibleForFree: false,
        }}
      />
      <Container wide className="pt-10 sm:pt-14">
        <Breadcrumbs items={[{ label: "National parks", href: PARKS_PATH }, { label: park.name }]} className="mb-6" />
        <div className="grid items-end gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
          <div>
            <Eyebrow>{park.region}</Eyebrow>
            <h1 className="mt-4 text-display">{park.name}</h1>
            <p className="mt-3 font-display text-2xl italic text-forest-800">{park.title}</p>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-[var(--ink-muted)]">{park.intro}</p>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-card)] bg-[#e9e5d8]">
            {park.image ? (
              <Image src={park.image} alt={park.imageAlt ?? park.name} fill priority sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover" />
            ) : (
              <Image src={RELIEF_MAP.src} alt="" fill priority sizes="(min-width: 1024px) 45vw, 100vw" className="object-contain p-4" />
            )}
          </div>
        </div>
      </Container>

      <Container wide className="grid gap-14 py-16 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
        <article className="min-w-0">
          {park.story.map((section, i) => (
            <section key={section.heading} className={i ? "mt-12" : ""}>
              <h2 className="text-display-sm">{section.heading}</h2>
              {section.paragraphs.map((text) => (
                <p key={text.slice(0, 32)} className="mt-4 text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">
                  {text}
                </p>
              ))}
              {i === 0 && park.detail ? (
                <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-[var(--radius-card)]">
                  <Image src={park.detail.src} alt={park.detail.alt} fill sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover" />
                </div>
              ) : null}
            </section>
          ))}

          <section className="mt-12">
            <h2 className="text-display-sm">Good to know</h2>
            <ul className="mt-5 space-y-3">
              {park.goodToKnow.map((item) => (
                <li key={item} className="flex gap-3 leading-relaxed text-[var(--ink-muted)]">
                  <Check className="mt-1 size-4 shrink-0 text-forest-700" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
          </section>
        </article>

        <aside className="space-y-6 lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-[var(--radius-card)] border border-[var(--line)] bg-[var(--paper-raised)] p-6">
            <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-faint)]">The park at a glance</p>
            <dl className="mt-4 divide-y divide-[var(--line)]">
              {park.facts.map((fact) => (
                <div key={fact.label} className="py-3">
                  <dt className="text-sm text-[var(--ink-faint)]">{fact.label}</dt>
                  <dd className="mt-0.5 font-medium">{fact.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-xs text-[var(--ink-faint)]">
              Figures from{" "}
              <a href={park.source.url} rel="noopener" className="underline underline-offset-4">{park.source.name}</a>, checked{" "}
              {factDate(park.source.checked)}.
            </p>
          </div>

          <div className="rounded-[var(--radius-card)] bg-forest-900 p-6 text-white">
            <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-sun-300">Best for</p>
            <p className="mt-2 font-display text-xl">{park.bestFor}</p>
            <ul className="mt-5 space-y-2">
              {park.links.map((link) => (
                <li key={link.href + link.label}>
                  <Link href={link.href} className="inline-flex items-center gap-1 text-sm font-semibold text-sun-300 underline underline-offset-4">
                    {link.label} <ArrowRight className="size-3.5" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
            <Button href="/enquire" variant="accent" className="mt-6 w-full">
              Plan a visit with us
            </Button>
          </div>
        </aside>
      </Container>

      <section className="border-t border-[var(--line)] bg-bone-100 py-14">
        <Container wide>
          <h2 className="text-xl">Rwanda&apos;s other national parks</h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-3">
            {others.map((other) => (
              <li key={other.id}>
                <Link href={parkPath(other)} className="group block rounded-[var(--radius-card)] border border-[var(--line)] bg-[var(--paper)] p-5 transition-colors hover:border-forest-700">
                  <span className="block font-display text-lg">{other.name}</span>
                  <span className="mt-1 block text-sm text-[var(--ink-muted)]">{other.title}</span>
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-forest-800">
                    Read the story <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>
    </PageShell>
  );
}
