import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageActions } from "@/components/layout/page-actions";
import { GuideSections, GuideText } from "@/components/guides/guide-blocks";
import { GuideNext } from "@/components/guides/guide-next";
import { PageHero, PageShell } from "@/components/layout/page-shell";
import { JsonLd } from "@/components/seo/json-ld";
import { Container } from "@/components/ui/primitives";
import { AUDIENCE_LABELS, factDate, factValue, type Fact } from "@/lib/facts";
import { flightsSoldOnline } from "@/lib/flight-shop";
import { guideOffer } from "@/lib/guide-offer";
import { GUIDES, guideBySlug, guidePath, guideSources, plainText, resolveGuide } from "@/lib/guides";
import { ogImagePath, pageMetadata } from "@/lib/seo";
import { getSite } from "@/lib/settings";
import { site as siteMeta } from "@/lib/site";

/**
 * One guide (brief §9.6): a direct answer first, then the figures with their
 * sources. Every number is a facts-registry entry; a withheld (expired)
 * critical fact takes its sentence with it, and the guide goes noindex when
 * its answer or fee table can no longer be stated in full.
 */

export const revalidate = 3600;

export function generateStaticParams() {
  return GUIDES.map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const guide = guideBySlug((await params).slug);
  if (!guide) return {};
  const resolved = resolveGuide(guide, new Date());
  const { name } = await getSite();
  const month = resolved.lastVerified
    ? new Date(`${resolved.lastVerified}T12:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })
    : null;
  return pageMetadata({
    title: `${guide.title}${month ? ` (${month})` : ""} | ${name}`,
    absolute: true,
    description: guide.description,
    path: guidePath(guide),
    photo: guide.photo ?? "film",
    kicker: guide.kicker,
    type: "article",
    index: resolved.index,
  });
}

/** The photograph each guide opens on, of the place it is about. */
const photographs: Record<string, string> = {
  "akagera-national-park-entrance-fees": "/media/photos/film-elephant-akagera.jpg",
  "best-time-to-visit-rwanda": "/media/photos/film-tea-fields.jpg",
  "lake-kivu-rwanda": "/media/photos/lake-kivu-fishermen.jpg",
  "is-rwanda-safe-to-visit": "/media/photos/kigali-skyline.jpg",
  "rwanda-gorilla-permit-price": "/media/photos/film-gorilla-mother.jpg",
  "rwanda-visa-on-arrival": "/media/photos/rwandair-takeoff.jpg",
  "what-to-wear-in-rwanda": "/media/photos/volcanoes-trek.jpeg",
  "things-to-do-in-kigali": "/media/photos/film-kigali-roundabout.jpg",
  "how-to-book-a-gorilla-permit-in-rwanda": "/media/photos/gorilla-bamboo.jpg",
  "rwanda-trip-cost": "/media/photos/film-kivu-road.jpg",
  "arriving-at-kigali-airport": "/media/photos/kigali-city-centre-aerial.png",
  "nyungwe-canopy-walk-and-chimpanzee-trekking-prices": "/media/photos/nyungwe-canopy-walk.jpeg",
  "how-many-days-in-rwanda": "/media/photos/nyungwe-road.jpg",
  "rwanda-or-uganda-for-gorilla-trekking": "/media/photos/virunga-volcano.jpg",
};

function FactsTable({ facts }: { facts: Fact[] }) {
  return (
    <div className="mt-8 overflow-x-auto">
      <table className="w-full min-w-[36rem] text-left text-sm">
        <thead>
          <tr className="border-b border-[var(--line-strong)]">
            <th scope="col" className="py-2 pr-4 font-semibold">Who</th>
            <th scope="col" className="py-2 pr-4 font-semibold">Fee</th>
            <th scope="col" className="py-2 pr-4 font-semibold">What</th>
            <th scope="col" className="py-2 font-semibold">Source</th>
          </tr>
        </thead>
        <tbody>
          {facts.map((f) => (
            <tr key={f.key} className="border-b border-[var(--line)] align-top">
              <th scope="row" className="py-3 pr-4 font-normal">{AUDIENCE_LABELS[f.audience]}</th>
              <td className="tnum py-3 pr-4 font-semibold">{factValue(f)}</td>
              <td className="py-3 pr-4">
                {f.label}
                {f.validTo ? <span className="block text-xs text-[var(--ink-faint)]">Until {factDate(f.validTo)}</span> : null}
                {f.note ? <span className="block text-xs text-[var(--ink-faint)]">{f.note}</span> : null}
              </td>
              <td className="py-3">
                <a href={f.sourceUrl} rel="noopener" className="underline underline-offset-4">{f.sourceName}</a>
                <span className="block text-xs text-[var(--ink-faint)]">Checked {factDate(f.verifiedAt)}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-[var(--ink-faint)]">Government fees are shown in US dollars, as the Government of Rwanda publishes them.</p>
    </div>
  );
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const guide = guideBySlug((await params).slug);
  if (!guide) notFound();
  const now = new Date();
  const resolved = resolveGuide(guide, now);
  const { facts } = resolved;
  const [site, flightsOnline] = await Promise.all([getSite(), flightsSoldOnline()]);
  const offer = guideOffer(guide.slug, site.publications, flightsOnline);
  const pageUrl = new URL(guidePath(guide), siteMeta.url).toString();
  const sources = guideSources(facts);
  const tableFacts = (guide.tableKeys ?? []).flatMap((key) => facts.filter((f) => f.key === key));
  const questions = (guide.questions ?? []).flatMap((item) => {
    const answer = plainText(item.a, facts);
    return answer ? [{ ...item, answer }] : [];
  });
  const related = (guide.related ?? []).flatMap((slug) => {
    const other = guideBySlug(slug);
    return other && resolveGuide(other, now).index ? [other] : [];
  });

  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: guide.description,
    url: pageUrl,
    mainEntityOfPage: pageUrl,
    datePublished: guide.published,
    ...(resolved.lastVerified ? { dateModified: resolved.lastVerified } : {}),
    image: new URL(ogImagePath(guide.title, guide.photo ?? "film", guide.kicker), siteMeta.url).toString(),
    author: { "@type": "Organization", name: `${site.name} travel desk`, url: new URL("/about", siteMeta.url).toString() },
    publisher: { "@type": "Organization", name: site.name, logo: { "@type": "ImageObject", url: new URL("/icon.png", siteMeta.url).toString() } },
    citation: sources.map((source) => ({ "@type": "CreativeWork", name: source.name, url: source.url })),
  };
  // Only the questions the page shows, with the answers as it shows them.
  const faq = questions.length
    ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: questions.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        })),
      }
    : null;

  return (
    <PageShell overHero offer={offer}>
      <JsonLd data={article} />
      {faq ? <JsonLd data={faq} /> : null}
      <PageHero
        size="short"
        title={guide.title}
        crumbs={[{ label: "Travel guides", href: "/guides" }, { label: guide.title }]}
        image={photographs[guide.slug] ?? "/media/photos/rwanda-sunrise.jpg"}
      >
        <PageActions onDark second={false} className="mt-8" />
      </PageHero>
      <Container className="max-w-3xl py-12 sm:py-16">
        <p className="text-[1.25rem] leading-relaxed"><GuideText text={guide.answer} facts={facts} /></p>
        {tableFacts.length ? <FactsTable facts={tableFacts} /> : null}
        {resolved.withheld.length ? (
          <p className="mt-6 border-l-2 border-[var(--line-strong)] pl-4 text-sm">
            Some figures are being re-checked against their source and are not shown until they are confirmed.
          </p>
        ) : null}
        {offer ? <GuideNext slug={guide.slug} /> : null}
        <div className="leading-relaxed">
          <GuideSections sections={guide.sections} facts={facts} />
          {questions.length ? (
            <section>
              <h2 className="mt-12 text-display-sm">Questions people ask</h2>
              <dl className="mt-2">
                {questions.map((item) => (
                  <div key={item.q} className="mt-5">
                    <dt className="font-semibold">{item.q}</dt>
                    <dd className="mt-1 text-[var(--ink-muted)]"><GuideText text={item.a} facts={facts} /></dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}
        </div>
        <section className="mt-14 bg-bone-100 p-6 sm:p-8">
          <h2 className="text-xl">Plan it with our Kigali desk</h2>
          <ul className="mt-3 space-y-2">
            {guide.bookable.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="font-semibold underline underline-offset-4">{link.label}</Link>
              </li>
            ))}
          </ul>
        </section>
        {related.length ? (
          <section className="mt-10">
            <h2 className="text-xl">Read next</h2>
            <ul className="mt-3 space-y-2">
              {related.map((other) => (
                <li key={other.slug}>
                  <Link href={guidePath(other)} className="underline underline-offset-4">{other.title}</Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {sources.length ? (
          <section className="mt-10">
            <h2 className="text-xl">Sources</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {sources.map((source) => (
                <li key={source.url}>
                  <a href={source.url} rel="noopener" className="underline underline-offset-4">{source.name}</a>
                  <span className="text-[var(--ink-faint)]">
                    {source.kind === "press" ? ", a newspaper reporting the official notice" : ""}. Checked {factDate(source.checked)}.
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <p className="mt-10 text-sm text-[var(--ink-faint)]">
          By the {site.name} travel desk, Kigali. First published {factDate(guide.published)}
          {resolved.lastVerified ? `; last checked ${factDate(resolved.lastVerified)}` : ""}. Every figure on this page comes from
          the sources listed above.
        </p>
      </Container>
    </PageShell>
  );
}
