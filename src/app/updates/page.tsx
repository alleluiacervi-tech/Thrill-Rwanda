import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, PageShell } from "@/components/layout/page-shell";
import { Container } from "@/components/ui/primitives";
import { FACT_CHANGES, factDate } from "@/lib/facts";
import { pageMetadata } from "@/lib/seo";
import { getSite } from "@/lib/settings";

/** "What changed in Rwanda travel" (brief §6.1): a dated entry for every change to a fact we publish. */

export async function generateMetadata(): Promise<Metadata> {
  const { name } = await getSite();
  return pageMetadata({
    title: `What changed in Rwanda travel: permits, visas and fees | ${name}`,
    absolute: true,
    description: "A dated log of every change to the Rwanda travel facts we publish: permit prices, visa fees, venue capacities and more, with sources.",
    path: "/updates",
    photo: "summit",
    kicker: "Rwanda travel updates",
    index: FACT_CHANGES.length > 0,
  });
}

export default function UpdatesPage() {
  const entries = [...FACT_CHANGES].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <PageShell>
      <Container className="max-w-3xl py-12 sm:py-16">
        <Breadcrumbs items={[{ label: "Guides", href: "/guides" }, { label: "What changed" }]} className="mb-6" />
        <h1 className="text-display">What changed in Rwanda travel</h1>
        <p className="mt-4 text-lg text-[var(--ink-muted)]">
          Every time a fee, rule or figure we publish changes at its source, we update the page that states it and log it here.
        </p>
        <ol className="mt-10 space-y-8 border-l border-[var(--line-strong)] pl-6">
          {entries.map((entry) => (
            <li key={`${entry.date}-${entry.title}`}>
              <p className="text-sm text-[var(--ink-faint)]">
                <time dateTime={entry.date}>{factDate(entry.date)}</time>
              </p>
              <h2 className="mt-1 text-xl">{entry.title}</h2>
              <p className="mt-2 text-[var(--ink-muted)]">{entry.body}</p>
              {entry.href ? (
                <Link href={entry.href} className="mt-2 inline-block text-sm font-semibold underline underline-offset-4">
                  Read the page
                </Link>
              ) : null}
            </li>
          ))}
        </ol>
      </Container>
    </PageShell>
  );
}
