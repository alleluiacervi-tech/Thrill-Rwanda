import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, PageShell } from "@/components/layout/page-shell";
import { Container } from "@/components/ui/primitives";
import { factDate } from "@/lib/facts";
import { GUIDES, resolveGuide } from "@/lib/guides";
import { pageMetadata } from "@/lib/seo";
import { getSite } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const { name } = await getSite();
  const live = GUIDES.map((g) => resolveGuide(g, new Date())).filter((g) => g.index);
  return pageMetadata({
    title: `Rwanda travel guides: permits, visas and fees, checked at the source | ${name}`,
    absolute: true,
    description: "Gorilla permit prices, visa fees and other Rwanda travel facts, each quoted from its official source with the day we last checked it.",
    path: "/guides",
    photo: "volcanoes",
    kicker: "Rwanda travel guides",
    index: live.length > 0,
  });
}

export default function GuidesPage() {
  const guides = GUIDES.map((g) => resolveGuide(g, new Date())).filter((g) => g.facts.length > 0);
  return (
    <PageShell>
      <Container className="max-w-3xl py-12 sm:py-16">
        <Breadcrumbs items={[{ label: "Guides" }]} className="mb-6" />
        <h1 className="text-display">Rwanda travel guides</h1>
        <p className="mt-4 text-lg text-[var(--ink-muted)]">
          Fees and rules for travelling in Rwanda, each quoted from its official source with the day we last read it. When a source
          changes, the guide changes the same day and the change is logged on{" "}
          <Link href="/updates" className="underline underline-offset-4">What changed</Link>.
        </p>
        <ul className="mt-10 space-y-6">
          {guides.map(({ guide, lastVerified }) => (
            <li key={guide.slug} className="rounded-2xl border border-[var(--line)] p-6">
              <h2 className="text-2xl">
                <Link href={`/guides/${guide.slug}`} className="underline-offset-4 hover:underline">{guide.title}</Link>
              </h2>
              <p className="mt-2 text-[var(--ink-muted)]">{guide.description}</p>
              {lastVerified ? <p className="mt-2 text-sm text-[var(--ink-faint)]">Checked {factDate(lastVerified)}</p> : null}
            </li>
          ))}
        </ul>
      </Container>
    </PageShell>
  );
}
