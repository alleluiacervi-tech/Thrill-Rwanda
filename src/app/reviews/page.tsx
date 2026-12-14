import type { Metadata } from "next";
import { PageShell, PageHero } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { Container, Rating, SectionHead } from "@/components/ui/primitives";
import { platformRating, recentReviews } from "@/lib/reviews";
import { robotsForCount } from "@/lib/search-visibility";
import { withSharing } from "@/lib/seo";

const publishedDescription =
  "What travellers say after a completed booking. Reviews are published only once the trip is marked complete.";
const emptyDescription =
  "How reviews work at Thrill Rwanda: only travellers who have completed a booking can review it, and we publish the poor ones too.";

export async function generateMetadata(): Promise<Metadata> {
  const count = await platformRating().then((summary) => summary.count).catch(() => 0);
  const robots = robotsForCount(count);
  return withSharing({
    title: "Reviews",
    description: count > 0 ? publishedDescription : emptyDescription,
    alternates: { canonical: "/reviews" },
    ...(robots ? { robots } : {}),
  }, "film");
}

// Reviews change as customers leave them and admins approve them.
export const revalidate = 300;

export default async function ReviewsPage() {
  const [summary, reviews] = await Promise.all([
    platformRating(),
    recentReviews(30),
  ]);

  const hasReviews = summary.count > 0 && summary.value !== null;

  // Nothing to show yet: say how reviews are collected, not that there are none.
  if (!hasReviews) {
    return (
      <PageShell overHero>
        <PageHero
          eyebrow="Reviews"
          title="How we collect reviews"
          lede="We publish only what travellers write after a trip with us, the poor reviews too."
          crumbs={[{ label: "Reviews" }]}
        />
        <Container className="max-w-3xl py-16">
          <ol className="space-y-6">
            {[
              ["You travel with us", "Every review is tied to a booking that is marked complete."],
              ["You are invited to write one", "Open your booking after the trip and the review form is there."],
              ["Our team approves it", "We check it is genuine and publish it as written. We do not write or edit reviews ourselves."],
            ].map(([title, body], i) => (
              <li key={title} className="flex gap-4">
                <span className="tnum grid size-8 shrink-0 place-items-center rounded-full bg-forest-800 text-sm font-semibold text-bone-50">
                  {i + 1}
                </span>
                <div>
                  <h2 className="text-lg">{title}</h2>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--ink-muted)]">{body}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-10 flex flex-wrap gap-3">
            <Button href="/enquire" variant="accent" size="lg">
              Plan a trip
            </Button>
            <Button href="/account/bookings" variant="outline" size="lg">
              My bookings
            </Button>
          </div>
        </Container>
      </PageShell>
    );
  }

  return (
    <PageShell overHero>
      <PageHero
        eyebrow="Reviews"
        title={`${summary.value!.toFixed(1)} average, from ${summary.count} ${summary.count === 1 ? "trip" : "trips"}`}
        lede="Every review here comes from a completed booking made on this platform. We publish the poor ones too."
        crumbs={[{ label: "Reviews" }]}
      />

      <Container wide className="grid gap-14 py-16 lg:grid-cols-[20rem_1fr] lg:gap-20">
        <aside className="min-w-0 lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-[var(--radius-card)] border border-[var(--line)] bg-[var(--paper-raised)] p-7">
            <p className="tnum font-display text-6xl font-semibold">
              {summary.value!.toFixed(1)}
            </p>
            <Rating value={summary.value!} count={summary.count} className="mt-3" />

            <ul className="mt-7 space-y-2.5">
              {summary.distribution.map((row) => (
                <li key={row.stars} className="flex items-center gap-3">
                  <span className="tnum w-3 text-2xs text-[var(--ink-faint)]">
                    {row.stars}
                  </span>
                  <span
                    className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--paper-sunken)]"
                    role="img"
                    aria-label={`${row.share}% gave ${row.stars} stars`}
                  >
                    <span
                      className="block h-full rounded-full bg-sun-500"
                      style={{ width: `${row.share}%` }}
                    />
                  </span>
                  <span className="tnum w-8 text-right text-2xs text-[var(--ink-faint)]">
                    {row.share}%
                  </span>
                </li>
              ))}
            </ul>

            <p className="mt-7 border-t border-[var(--line)] pt-5 text-2xs leading-relaxed text-[var(--ink-faint)]">
              Reviews can only be left by customers whose booking is marked
              completed, so every rating is tied to a real trip.
            </p>
          </div>
        </aside>

        <div className="min-w-0">
          <div className="space-y-4">
            {reviews.map((r) => (
              <figure
                key={r.id}
                className="rounded-[var(--radius-card)] border border-[var(--line)] bg-[var(--paper-raised)] p-7"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Rating value={r.rating} />
                  <span className="text-2xs text-[var(--ink-faint)]">
                    {r.subject}
                  </span>
                </div>
                {r.comment ? (
                  <blockquote className="mt-4 text-base leading-relaxed">
                    {r.comment}
                  </blockquote>
                ) : null}
                <figcaption className="mt-5 border-t border-[var(--line)] pt-4">
                  <span className="block font-medium">{r.authorName}</span>
                  <span className="tnum mt-0.5 block text-2xs uppercase tracking-[0.14em] text-[var(--ink-faint)]">
                    {new Intl.DateTimeFormat("en-GB", {
                      dateStyle: "medium",
                      timeZone: "UTC",
                    }).format(r.createdAt)}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </Container>

      <section className="border-t border-[var(--line)] py-20">
        <Container wide>
          <SectionHead
            eyebrow="Travelled with us?"
            title="Leave a review"
            align="center"
            lede="Open your booking once the trip is marked complete and the review form is right there."
            action={
              <Button href="/account/bookings" variant="accent" size="lg">
                My bookings
              </Button>
            }
          />
        </Container>
      </section>
    </PageShell>
  );
}
