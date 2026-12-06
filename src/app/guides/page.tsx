import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { Container } from "@/components/ui/primitives";
import { publishedFacts } from "@/lib/facts";
import { canonicalPath } from "@/lib/search-visibility";

export async function generateMetadata(): Promise<Metadata> {
  const facts = publishedFacts();
  return {
    title: "Guides",
    description: "Official figures for Rwanda travel, each copied from its source page with the date it was read.",
    alternates: { canonical: canonicalPath("/guides") },
    openGraph: { url: "/guides" },
    ...(facts.length === 0 ? { robots: { index: false, follow: true } } : {}),
  };
}

export default function GuidesPage() {
  const facts = publishedFacts();
  return (
    <PageShell>
      <Container className="max-w-3xl py-16">
        <h1 className="text-display">Guides</h1>
        {facts.length === 0 ? (
          <p className="mt-6">
            Park fees, visa fees, transfer prices and fares are not published on this page.
            A figure appears here only after it is copied from an official page, with that page’s URL and the date it was read.
          </p>
        ) : (
          <ul className="mt-8 space-y-6">
            {facts.map((fact) => (
              <li key={fact.id}>
                <h2 className="text-2xl">{fact.label}</h2>
                <p className="mt-2">{fact.quote}</p>
                <p className="mt-2 tabular-nums">
                  {fact.value} {fact.unit}
                </p>
                <p className="mt-2 text-sm">
                  Copied from <a href={fact.sourceUrl} className="underline underline-offset-4">{fact.sourceUrl}</a> on {fact.verifiedAt}.
                </p>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-8 text-sm">
          <Link href="/enquire" className="underline underline-offset-4">Ask the desk for a written quote</Link>
        </p>
      </Container>
    </PageShell>
  );
}
