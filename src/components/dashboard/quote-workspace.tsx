import { quoteContentHash } from "@/lib/quote-render";
import type { QuoteSnapshot } from "@/lib/quote-rules";
import { randomUUID } from "node:crypto";
import Link from "next/link";
import { db } from "@/lib/db";
import { canWriteQuotes } from "@/lib/quotes";
import { formatQuoteMoney } from "@/lib/quote-rules";
import {
  QuoteEditor,
  QuoteAcceptanceForm,
  NotificationRetryButton,
} from "@/components/dashboard/quote-editor";
import { Fold, Panel } from "@/components/dashboard/dash-ui";
import { label } from "@/lib/enquiry-workflow";
import type { EnquiryActor } from "@/lib/enquiry-workflow";
export async function QuoteWorkspace({
  enquiry,
  actor,
  base,
  businessEvent = false,
}: {
  enquiry: {
    id: string;
    reference: string;
    version: number;
    status: string;
    service: string;
    ownerId: string | null;
    email: string | null;
    replyChannel: string;
  };
  actor: EnquiryActor;
  base: string;
  businessEvent?: boolean;
}) {
  const [quotes, acceptance, jobs] = await Promise.all([
    db.quoteVersion.findMany({
      where: { enquiryId: enquiry.id },
      orderBy: { number: "desc" },
      select: {
        id: true,
        number: true,
        totalMinor: true,
        snapshot: true,
        contentHash: true,
        currency: true,
        issuedAt: true,
        expiresAt: true,
        paymentDeadline: true,
      },
      take: 50,
    }),
    db.quoteAcceptance.findUnique({ where: { enquiryId: enquiry.id } }),
    db.notificationJob.findMany({
      where: { enquiryId: enquiry.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        kind: true,
        channel: true,
        status: true,
        attempts: true,
        lastError: true,
        sentAt: true,
        firstAttemptAt: true,
        deliveries: {
          orderBy: { startedAt: "desc" },
          take: 5,
          select: {
            id: true,
            number: true,
            status: true,
            errorCode: true,
            startedAt: true,
          },
        },
      },
      take: 30,
    }),
  ]);
  const now = new Date();
  const writable = canWriteQuotes(actor, enquiry.ownerId);
  const latest = quotes[0];
  return (
    <>
    <Panel title="Quotes" description="The written price the client says yes to. To change one, send a new version; the client can only accept the latest.">
      <ul className="space-y-3">
        {quotes.map((q, index) => (
          <li key={q.id} className="rounded-xl border border-[var(--line)] p-4">
            <Link
              className="font-medium text-lake-700 hover:underline"
              href={`${base}/${enquiry.reference}/quotes/${q.id}`}
            >
              Quote {q.number}:{" "}
              {formatQuoteMoney(q.totalMinor, q.currency)}
            </Link>
            <p>
              {index ? "Replaced by a newer one" : "Latest"} ·{" "}
              {q.expiresAt <= new Date()
                ? "Expired"
                : `Valid until ${q.expiresAt.toLocaleString("en-GB", { timeZone: "Africa/Kigali" })} `}
              {acceptance?.quoteId === q.id ? " · Accepted by the client" : ""}
            </p>
          </li>
        ))}
      </ul>
      {!quotes.length && (
        <p className="text-sm text-[var(--ink-muted)]">No quote sent yet.</p>
      )}
      {writable &&
        !acceptance &&
        ["CONTACTED", "NEEDS_INFORMATION", "QUOTE_SENT"].includes(
          enquiry.status,
        ) && (
          <QuoteEditor
            key={enquiry.version}
            reference={enquiry.reference}
            enquiryVersion={enquiry.version}
            intentKey={randomUUID()}
            businessEvent={businessEvent}
            transport={enquiry.service === "TRANSPORT"}
            seed={
              latest &&
              quoteContentHash(latest.snapshot as QuoteSnapshot) ===
                latest.contentHash
                ? (latest.snapshot as QuoteSnapshot)
                : undefined
            }
            emailAllowed={!!enquiry.email && enquiry.replyChannel === "EMAIL"}
          />
        )}
      {!enquiry.ownerId && (
        <p className="mt-2 text-sm">First choose who is looking after this request, then you can write a quote.</p>
      )}
      {writable &&
        !acceptance &&
        latest &&
        enquiry.status === "QUOTE_SENT" &&
        latest.expiresAt > new Date() &&
        latest.paymentDeadline > new Date() && (
          <QuoteAcceptanceForm
            key={`accept-${enquiry.version}`}
            reference={enquiry.reference}
            quoteId={latest.id}
            enquiryVersion={enquiry.version}
            number={latest.number}
          />
        )}
      {acceptance && (
        <p className="mt-4">
          {acceptance.customerName} accepted by{" "}
          {acceptance.channel.toLowerCase()} on{" "}
          {acceptance.acceptedAt.toLocaleString("en-GB", {
            timeZone: "Africa/Kigali",
          })}{" "}
          (Kigali time). Record the payment under Payments and costs.
        </p>
      )}
    </Panel>
    {jobs.length > 0 && (
    <Fold
      title="Emails and alerts for this request"
      description={jobs.some((j) => ["FAILED", "BLOCKED"].includes(j.status)) ? "Some were not sent" : "All fine"}
      open={jobs.some((j) => ["FAILED", "BLOCKED"].includes(j.status))}
    >
      <p className="text-sm text-[var(--ink-muted)]">“Sent” means the email left us. It does not tell us whether the client has read it.</p>
      <ul className="mt-4 space-y-3">
        {jobs.map((job) => (
          <li
            key={job.id}
            className="rounded-xl border border-[var(--line)] p-4"
          >
            <p>
              <span className="font-medium">{label(job.kind)}</span>
              {job.channel === "EMAIL" ? " by email" : ` (${label(job.channel).toLowerCase()})`}:{" "}
              {{ PENDING: "waiting to go", SENDING: "being sent", SENT: "sent", FAILED: "not sent", BLOCKED: "not sent", CANCELLED: "cancelled" }[job.status]}
              {job.lastError ? `. Reason: ${label(job.lastError).toLowerCase()}` : ""}
            </p>
            {job.sentAt && (
              <p>
                Sent{" "}
                {job.sentAt.toLocaleString("en-GB", {
                  timeZone: "Africa/Kigali",
                })}{" "}
                (Kigali time)
              </p>
            )}
            <ul>
              {job.deliveries.map((attempt) => (
                <li key={attempt.id} className="text-sm">
                  Try {attempt.number}: {label(attempt.status).toLowerCase()}
                  {attempt.errorCode ? ` (${label(attempt.errorCode).toLowerCase()})` : ""}
                </li>
              ))}
            </ul>
            {(actor.role === "ADMIN" ||
              (["SALES", "OPERATIONS"].includes(actor.staffRole ?? "") &&
                enquiry.ownerId === actor.id)) &&
              ["FAILED", "BLOCKED"].includes(job.status) &&
              job.attempts < 5 &&
              job.lastError !== "DELIVERY_REVIEW_REQUIRED" &&
              (!job.firstAttemptAt ||
                now.getTime() - job.firstAttemptAt.getTime() <
                  23 * 3600000) && <NotificationRetryButton jobId={job.id} />}
          </li>
        ))}
      </ul>
    </Fold>
    )}
    </>
  );
}
