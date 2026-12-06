import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs, PageShell } from "@/components/layout/page-shell";
import { JsonLd } from "@/components/seo/json-ld";
import { Container } from "@/components/ui/primitives";
import { AUDIENCE_LABELS, factDate, factValue, type Fact } from "@/lib/facts";
import { GUIDES, guideBySlug, resolveGuide, type ResolvedGuide } from "@/lib/guides";
import { ogImagePath, pageMetadata } from "@/lib/seo";
import { getSite } from "@/lib/settings";
import { site as siteMeta } from "@/lib/site";

/**
 * One guide (brief §9.6): a direct answer first, then the figures with their
 * sources. Every number is a facts-registry entry; a withheld (expired)
 * critical fact takes its sentence with it and the guide goes noindex.
 */

export const revalidate = 3600;

export function generateStaticParams() {
  return GUIDES.map((guide) => ({ slug: guide.slug }));
}

const find = (resolved: ResolvedGuide, key: string) => resolved.facts.find((f) => f.key === key) ?? null;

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
    path: `/guides/${guide.slug}`,
    photo: guide.slug.includes("gorilla") ? "volcanoes" : "film",
    kicker: guide.kicker,
    type: "article",
    index: resolved.index,
  });
}

function Answer({ resolved }: { resolved: ResolvedGuide }) {
  const checked = resolved.lastVerified ? factDate(resolved.lastVerified) : null;
  if (resolved.guide.slug === "rwanda-gorilla-permit-price") {
    const standard = find(resolved, "gorilla-permit-standard");
    const eac = find(resolved, "gorilla-permit-promo-rwandan-eac");
    const african = find(resolved, "gorilla-permit-promo-african");
    return (
      <p>
        {standard ? <>A gorilla trekking permit in Rwanda&apos;s Volcanoes National Park costs {factValue(standard)} for most visitors. </> : null}
        {eac && african ? (
          <>
            Until {factDate(eac.validTo!)}, Rwandan and EAC citizens pay {factValue(eac)} and African citizens and residents pay{" "}
            {factValue(african)}, except from June to October.{" "}
          </>
        ) : null}
        {checked ? <>Checked {checked} against the Rwanda Development Board&apos;s announcements.</> : null}
      </p>
    );
  }
  const single = find(resolved, "visa-on-arrival-single");
  const multiple = find(resolved, "visa-multiple-entry");
  const waiver = find(resolved, "visa-waiver-au-commonwealth-francophonie");
  const eac = find(resolved, "visa-waiver-eac");
  return (
    <p>
      Every nationality can get a visa on arrival in Rwanda.{" "}
      {single ? <>A single entry of up to 30 days costs {factValue(single)}</> : null}
      {single && multiple ? <>, and multiple entries over 90 days cost {factValue(multiple)}. </> : single ? ". " : null}
      {waiver ? <>Nationals of African Union, Commonwealth and Francophonie countries pay nothing for 30 days</> : null}
      {waiver && eac ? <>, and EAC nationals pay nothing for up to six months. </> : waiver ? ". " : null}
      {checked ? <>Checked {checked} against the Government of Rwanda&apos;s own pages.</> : null}
    </p>
  );
}

function Body({ resolved }: { resolved: ResolvedGuide }) {
  if (resolved.guide.slug === "rwanda-gorilla-permit-price") {
    const standard = find(resolved, "gorilla-permit-standard");
    const eac = find(resolved, "gorilla-permit-promo-rwandan-eac");
    return (
      <>
        <h2 className="mt-12 text-display-sm">What the permit covers</h2>
        <p className="mt-4">
          {standard?.note ?? "One hour with a habituated gorilla family in Volcanoes National Park."} The permit is for one trek on
          the day it names.
        </p>
        <h2 className="mt-12 text-display-sm">The 2027 rates</h2>
        <p className="mt-4">
          {eac?.validTo ? <>The promotional rates end on {factDate(eac.validTo)}. </> : null}
          When we last checked, on {factDate(resolved.lastVerified!)}, we had not seen a 2027 tariff from the Rwanda Development Board.
          This page changes the day new rates are published, and the change is logged on{" "}
          <Link href="/updates" className="underline underline-offset-4">What changed</Link>.
        </p>
        <h2 className="mt-12 text-display-sm">Booking a gorilla trek with us</h2>
        <p className="mt-4">
          Tell our Kigali desk your dates and your residency, since the permit price depends on it, and we plan the trip around a
          permit for your day: transport to Kinigi, a stay near the park and the rest of your time in Rwanda.
        </p>
      </>
    );
  }
  return (
    <>
      <h2 className="mt-12 text-display-sm">Before you fly</h2>
      <ul className="mt-4 list-disc space-y-2 pl-5">
        <li>
          You do not have to apply before you travel: the visa is issued and paid for when you land. You can also apply online
          beforehand on{" "}
          <a href="https://irembo.gov.rw" rel="noopener" className="underline underline-offset-4">Irembo</a>, the Government of
          Rwanda&apos;s services portal.
        </li>
        <li>Visa fees are not refundable.</li>
        <li>
          Travellers from countries where yellow fever is endemic, or with an active outbreak, must show a valid yellow fever
          vaccination certificate on arrival.
        </li>
        <li>
          Some nationalities get a free 90-day visa on arrival; the list is on the{" "}
          <a href={resolved.facts[0]?.sourceUrl} rel="noopener" className="underline underline-offset-4">embassy page</a>.
        </li>
      </ul>
      <h2 className="mt-12 text-display-sm">Arriving in Kigali</h2>
      <p className="mt-4">
        International flights land at Kigali International Airport (KGL) in Kanombe. If you would rather be met at arrivals, our
        desk books airport pickups; if you are still choosing flights, our fare pages show what each route from Kigali has cost.
      </p>
    </>
  );
}

function FactsTable({ facts }: { facts: Fact[] }) {
  return (
    <div className="mt-8 overflow-x-auto">
      <table className="w-full min-w-[36rem] text-left text-sm">
        <thead>
          <tr className="border-b border-[var(--line-strong)]">
            <th scope="col" className="py-2 pr-4 font-semibold">Who</th>
            <th scope="col" className="py-2 pr-4 font-semibold">What</th>
            <th scope="col" className="py-2 pr-4 text-right font-semibold">Fee</th>
            <th scope="col" className="py-2 font-semibold">Source</th>
          </tr>
        </thead>
        <tbody>
          {facts.map((f) => (
            <tr key={f.key} className="border-b border-[var(--line)] align-top">
              <th scope="row" className="py-3 pr-4 font-normal">{AUDIENCE_LABELS[f.audience]}</th>
              <td className="py-3 pr-4">
                {f.label}
                {f.validTo ? <span className="block text-xs text-[var(--ink-faint)]">Until {factDate(f.validTo)}</span> : null}
                {f.note ? <span className="block text-xs text-[var(--ink-faint)]">{f.note}</span> : null}
              </td>
              <td className="tnum py-3 pr-4 text-right font-semibold">{factValue(f)}</td>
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
  const resolved = resolveGuide(guide, new Date());
  const site = await getSite();
  const pageUrl = new URL(`/guides/${guide.slug}`, siteMeta.url).toString();
  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: guide.description,
    url: pageUrl,
    mainEntityOfPage: pageUrl,
    datePublished: guide.published,
    ...(resolved.lastVerified ? { dateModified: resolved.lastVerified } : {}),
    image: new URL(ogImagePath(guide.title, guide.slug.includes("gorilla") ? "volcanoes" : "film", guide.kicker), siteMeta.url).toString(),
    author: { "@type": "Organization", name: `${site.name} travel desk`, url: new URL("/about", siteMeta.url).toString() },
    publisher: { "@type": "Organization", name: site.name, logo: { "@type": "ImageObject", url: new URL("/icon.png", siteMeta.url).toString() } },
    citation: [...new Map(resolved.facts.map((f) => [f.sourceUrl, { "@type": "CreativeWork", name: f.sourceName, url: f.sourceUrl }])).values()],
  };

  return (
    <PageShell>
      <JsonLd data={article} />
      <Container className="max-w-3xl py-12 sm:py-16">
        <Breadcrumbs items={[{ label: "Guides", href: "/guides" }, { label: guide.title }]} className="mb-6" />
        <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-faint)]">{guide.kicker}</p>
        <h1 className="mt-2 text-display">{guide.title}</h1>
        <div className="mt-5 text-lg leading-relaxed text-[var(--ink-muted)]">
          <Answer resolved={resolved} />
        </div>
        {resolved.facts.length ? <FactsTable facts={resolved.facts} /> : null}
        {resolved.missing.length ? (
          <p className="mt-6 rounded-2xl border border-[var(--line)] p-4 text-sm">
            Some figures are being re-checked against their source and are not shown until they are confirmed.
          </p>
        ) : null}
        <div className="leading-relaxed">
          <Body resolved={resolved} />
        </div>
        <section className="mt-12 rounded-2xl border border-[var(--line)] p-6">
          <h2 className="text-xl">Plan it with our Kigali desk</h2>
          <ul className="mt-3 space-y-2">
            {guide.bookable.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="font-semibold underline underline-offset-4">{link.label}</Link>
              </li>
            ))}
          </ul>
        </section>
        <p className="mt-10 text-sm text-[var(--ink-faint)]">
          By the {site.name} travel desk, Kigali. First published {factDate(guide.published)}
          {resolved.lastVerified ? `; last checked ${factDate(resolved.lastVerified)}` : ""}. Sources are linked beside each figure.
        </p>
      </Container>
    </PageShell>
  );
}
