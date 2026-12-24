import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageActions } from "@/components/layout/page-actions";
import { PageHero, PageShell } from "@/components/layout/page-shell";
import { Container } from "@/components/ui/primitives";
import { factDate } from "@/lib/facts";
import { GUIDE_GROUPS, GUIDES, guidePath, resolveGuide, type GuideGroup } from "@/lib/guides";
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

const groupPhotos: Record<GuideGroup, string> = {
  "Before you decide": "/media/photos/volcanoes-summit-mist.jpeg",
  "Permits and park fees": "/media/photos/film-gorilla-face.jpg",
  "Planning the trip": "/media/photos/lake-kivu-islands.jpeg",
  "Once you are here": "/media/photos/film-kigali-roundabout.jpg",
};

export default function GuidesPage() {
  const guides = GUIDES.map((g) => resolveGuide(g, new Date())).filter((g) => g.facts.length > 0);
  return (
    <PageShell overHero>
      <PageHero
        title="Before you travel to Rwanda"
        lede="Permits, visas, park fees and when to go. Every figure comes from its official source, with the day we last read it."
        crumbs={[{ label: "Travel guides" }]}
        image="/media/photos/film-balloon-akagera.jpg"
      >
        <PageActions onDark className="mt-8" />
      </PageHero>
      {GUIDE_GROUPS.map((group) => {
        const inGroup = guides.filter(({ guide }) => guide.group === group);
        if (!inGroup.length) return null;
        return (
          <section key={group} className="border-b border-[var(--line)] py-16 sm:py-24">
            <Container wide className="grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-20">
              <div className="lg:sticky lg:top-28 lg:self-start">
                <h2 className="font-display text-[clamp(2.25rem,1.5rem+2.4vw,3.5rem)] font-light leading-[1] tracking-[-0.015em]">{group}</h2>
                <div className="relative mt-8 hidden aspect-[4/3] overflow-hidden bg-bone-200 lg:block">
                  <Image src={groupPhotos[group]} alt="" fill sizes="34vw" className="object-cover" />
                </div>
              </div>
              <ul className="border-t border-[var(--line-strong)]">
                {inGroup.map(({ guide, lastVerified }) => (
                  <li key={guide.slug} className="group relative border-b border-[var(--line-strong)] py-7">
                    <h3 className="font-display text-[1.75rem] font-light leading-[1.12] tracking-[-0.015em]">
                      <Link href={guidePath(guide)} className="underline-offset-[0.16em] after:absolute after:inset-0 group-hover:underline">{guide.title}</Link>
                    </h3>
                    <p className="mt-2 max-w-2xl leading-relaxed text-[var(--ink-muted)]">{guide.description}</p>
                    {lastVerified ? <p className="mt-2 text-sm text-[var(--ink-faint)]">Checked {factDate(lastVerified)}</p> : null}
                  </li>
                ))}
              </ul>
            </Container>
          </section>
        );
      })}
      <Container wide className="py-12 text-[var(--ink-muted)]">
        When a fee or a rule changes, we change the guide and list it on{" "}
        <Link href="/updates" className="underline underline-offset-4">What changed</Link>.
      </Container>
    </PageShell>
  );
}
