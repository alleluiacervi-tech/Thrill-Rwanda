import { notFound } from "next/navigation";
import { z } from "zod";
import { sendLetter } from "@/app/actions/newsletter-desk";
import { ActionButton } from "@/components/dashboard/action-button";
import { Panel, StatGrid, StatTile } from "@/components/dashboard/dash-ui";
import { DashboardHead } from "@/components/dashboard/dashboard-shell";
import { LetterForm } from "@/components/dashboard/letter-form";
import { db } from "@/lib/db";
import { emailChannel } from "@/lib/email/smtp";
import { ACTIVE, renderLetter } from "@/lib/newsletter";
import { requireAdmin } from "@/lib/session";
import { getSite } from "@/lib/settings";

export const metadata = { title: "Newsletter", robots: { index: false, follow: false } };

export default async function LetterPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("/admin/newsletter");
  const { id } = await params;
  const letter = z.uuid().safeParse(id).success ? await db.newsletterIssue.findUnique({ where: { id } }) : null;
  if (!letter) notFound();
  const [people, tally, site] = await Promise.all([
    db.newsletterSubscriber.count({ where: ACTIVE }),
    db.newsletterDelivery.groupBy({ by: ["status"], where: { issueId: id }, _count: true }),
    getSite(),
  ]);
  const draft = letter.status === "DRAFT";
  const count = (...statuses: string[]) => tally.filter((t) => statuses.includes(t.status)).reduce((n, t) => n + t._count, 0);
  const everyone = `${people} ${people === 1 ? "person" : "people"}`;

  return (
    <>
      <DashboardHead
        back={{ href: "/admin/newsletter", label: "Newsletter" }}
        title={letter.subject}
        lede={draft ? "A draft. Nobody has received it." : letter.status === "SENDING" ? "Going out now, a few at a time. You can close this page." : "Sent."}
      />
      {draft ? null : (
        <StatGrid cols={3}>
          <StatTile label="Delivered" value={count("SENT")} tone="good" />
          <StatTile label="Still to send" value={count("PENDING", "SENDING")} />
          <StatTile label="Not delivered" value={count("FAILED", "SKIPPED")} note="refused, or unsubscribed first" />
        </StatGrid>
      )}
      <div className="grid items-start gap-6 xl:grid-cols-2">
        {draft ? (
          <div className="space-y-6">
            <Panel title="Write"><LetterForm key={letter.updatedAt.toISOString()} letter={letter} /></Panel>
            <Panel title="Send it">
              {!emailChannel() ? (
                <p className="text-sm text-[var(--ink-muted)]">Email sending is not set up on this server, so newsletters cannot go out yet.</p>
              ) : people ? (
                <>
                  <p className="mb-4 text-sm leading-relaxed text-[var(--ink-muted)]">It goes to {everyone}. Save your changes first: the saved version is the one that is sent, and it cannot be called back.</p>
                  <ActionButton action={sendLetter} fields={{ id }} variant="accent" size="md" confirm={`Yes, send to ${everyone}`}>Send to {everyone}</ActionButton>
                </>
              ) : (
                <p className="text-sm text-[var(--ink-muted)]">Nobody has confirmed a subscription yet. You can send it once someone has.</p>
              )}
            </Panel>
          </div>
        ) : null}
        <Panel title="How it looks" description={draft ? "The saved version" : undefined} flush>
          <iframe title="Newsletter preview" sandbox="" srcDoc={renderLetter(letter, site, null).html} className="h-[44rem] w-full rounded-b-[var(--radius-card)] bg-white" />
        </Panel>
      </div>
    </>
  );
}
