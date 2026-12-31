import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/layout/page-shell";
import { NewsletterManage } from "@/components/newsletter/newsletter-manage";
import { Container } from "@/components/ui/primitives";
import { db } from "@/lib/db";
import { TOKEN } from "@/lib/newsletter";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Newsletter", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** Confirm or end one subscription. The token is the only key; the page never shows the address. */
export default async function NewsletterPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ leave?: string }> }) {
  const [{ token }, { leave }] = await Promise.all([params, searchParams]);
  if (!TOKEN.test(token)) notFound();
  const row = await db.newsletterSubscriber.findUnique({ where: { token }, select: { confirmedAt: true, unsubscribedAt: true } });
  if (!row) notFound();
  const left = !!row.unsubscribedAt && !!row.confirmedAt;
  const mode = leave === "1" || row.confirmedAt ? "leave" : "confirm";
  return (
    <PageShell>
      <section className="py-16 sm:py-20 lg:py-24">
        <Container className="max-w-xl">
          <h1 className="text-title">{left ? "You are unsubscribed" : mode === "confirm" ? "Confirm your subscription" : "Leave the newsletter"}</h1>
          {left ? (
            <p className="mt-6 text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">We no longer send you the newsletter. Changed your mind? Subscribe again at the foot of this page.</p>
          ) : (
            <NewsletterManage token={token} mode={mode} />
          )}
        </Container>
      </section>
    </PageShell>
  );
}
