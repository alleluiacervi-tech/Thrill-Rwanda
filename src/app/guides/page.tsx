import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, PageShell } from "@/components/layout/page-shell";
import { Container } from "@/components/ui/primitives";
import { factDate } from "@/lib/facts";
import { GUIDE_GROUPS, GUIDES, guidePath, resolveGuide } from "@/lib/guides";
import { pageMetadata } from "@/lib/seo";
import { getSite } from "@/lib/settings";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const { name } = await getSite();
  const live = GUIDES.map((g) => resolveGuide(g, new Date())).filter((g) => g.index);
  return pageMetadata({
    title: `Rwanda travel guides: permits, park fees, visas and when to go | ${name}`,
    absolute: true,
    description:
      "Plain answers for planning a trip to Rwanda: gorilla permits, park fees, visas, the best time to go, how many days and what to pack, each checked at its official source.",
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
          The questions people ask before a trip to Rwanda, answered from the official source for each fee and rule, with the day we
          last read it. When a source changes, the guide changes the same day and the change is logged on{" "}
          <Link href="/updates" className="underline underline-offset-4">What changed</Link>.
        </p>
        {GUIDE_GROUPS.map((group) => {
          const inGroup = guides.filter(({ guide }) => guide.group === group);
          if (!inGroup.length) return null;
          return (
            <section key={group}>
              <h2 className="mt-12 text-display-sm">{group}</h2>
              <ul className="mt-6 space-y-5">
                {inGroup.map(({ guide, lastVerified }) => (
                  <li key={guide.slug} className="rounded-2xl border border-[var(--line)] p-6">
                    <h3 className="text-xl">
                      <Link href={guidePath(guide)} className="underline-offset-4 hover:underline">{guide.title}</Link>
                    </h3>
                    <p className="mt-2 text-[var(--ink-muted)]">{guide.description}</p>
                    {lastVerified ? <p className="mt-2 text-sm text-[var(--ink-faint)]">Checked {factDate(lastVerified)}</p> : null}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </Container>
    </PageShell>
  );
}
