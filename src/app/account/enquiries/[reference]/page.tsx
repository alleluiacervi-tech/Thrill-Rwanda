import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/session";
import { paginate } from "@/lib/pagination";
import { Pagination } from "@/components/ui/pagination";
import { clientQuoteHistory, readClientCase } from "@/lib/client-portal";
import { AccountHead, AccountSection, Facts } from "@/components/dashboard/account-ui";
import { Button } from "@/components/ui/button";
import { longDate } from "@/lib/account-rows";
import { renderQuoteHtml } from "@/lib/quote-render";
import { SUPPORT_TOPICS } from "@/lib/support-topics";
import { ClientCaseForm } from "@/components/dashboard/client-case-form";
import { customerQuote, formatQuoteMoney, type QuoteSnapshot } from "@/lib/quote-rules";
import { AirlineLogo } from "@/components/booking/flight-marks";
import { airportCity } from "@/lib/flight-geography";
import { AirportFlag } from "@/components/booking/airport-flag";
import { label } from "@/lib/enquiry-workflow";
import { RequestProgressTracker } from "@/components/dashboard/request-progress";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ reference: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser("/account/enquiries"),
    { reference } = await params,
    e = await readClientCase(user.id, reference);
  if (!e) notFound();
  const latest = e.quoteVersions[0],
    query = await searchParams;
  const quotePage = paginate(query, e._count.quoteVersions, 10, "quotes");
  const quoteHistory = await clientQuoteHistory(
    user.id,
    e.reference,
    quotePage.skip,
    quotePage.take,
  );
  const canAccept =
    !e.quoteAcceptance &&
    latest &&
    e.status === "QUOTE_SENT" &&
    e.clientAccess.some((a) => a.canAccept) &&
    latest.expiresAt > new Date() &&
    latest.paymentDeadline > new Date();

  return (
    <>
      <AccountHead
        back={{ href: "/account/enquiries", label: "All requests" }}
        title={e.title}
        lede={<span className="tnum">Sent {longDate(e.createdAt)}. Reference {e.reference}</span>}
        action={
          e.service === "FLIGHT" ? (
            <Button href={`/account/enquiries/${e.reference}/trip`} variant="accent">See fares and tickets</Button>
          ) : undefined
        }
      />

      <RequestProgressTracker status={e.status} />

      <div className="mt-14 grid gap-x-16 gap-y-14 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:items-start">
        <div className="min-w-0">
          {e.requestedFlight && (
            <AccountSection title="Flights you asked for">
              <ul className="divide-y divide-[var(--line)]">
                {e.requestedFlight.legs.map((leg, i) => (
                  <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 py-4">
                    <span className="text-lg">
                      <AirportFlag value={leg.origin} /> {airportCity(leg.origin) ?? leg.origin} to <AirportFlag value={leg.destination} /> {airportCity(leg.destination) ?? leg.destination}
                    </span>
                    <span className="tnum text-[var(--ink-muted)]">{longDate(new Date(`${leg.departureDate}T00:00:00Z`), "UTC")}</span>
                  </li>
                ))}
              </ul>
              {e.requestedFlight.preferredAirline && (
                <p className="flex items-center gap-3 border-t border-[var(--line)] pt-4 text-[var(--ink-muted)]">
                  You prefer <AirlineLogo code={e.requestedFlight.preferredAirline} />
                </p>
              )}
            </AccountSection>
          )}

          {e.eventMilestones && (
            <AccountSection title="How your event is coming along">
              <Facts rows={e.eventMilestones.map(({ milestone, status }) => ({ label: label(milestone), value: label(status) }))} />
            </AccountSection>
          )}

          {e.financialCase?.instructions && (
            <AccountSection title="How to pay">
              <p className="max-w-prose whitespace-pre-wrap break-words pt-5 leading-relaxed">{e.financialCase.instructions}</p>
            </AccountSection>
          )}

          <AccountSection title={quoteHistory.length > 1 ? "Your quotes" : "Your quote"}>
            {quoteHistory.length === 0 ? (
              <p className="max-w-prose pt-5 leading-relaxed text-[var(--ink-muted)]">
                There&rsquo;s no quote yet. The desk checks prices with suppliers first, then your written quote appears here to read and download.
              </p>
            ) : null}
            {quoteHistory.map((q) => {
              const snapshot = q.snapshot as QuoteSnapshot;
              const accepted = q.id === e.quoteAcceptance?.quoteId;
              const replaced = !accepted && q.id !== latest?.id;
              return (
                <article key={q.id} className="border-b border-[var(--line)] py-7 last:border-b-0">
                  <div className="flex flex-col gap-x-10 gap-y-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <h3 className="break-words text-xl">{snapshot.serviceDescription}</h3>
                      <p className="mt-2 max-w-prose whitespace-pre-line break-words leading-relaxed text-[var(--ink-muted)]">{snapshot.travelSummary}</p>
                    </div>
                    <div className="shrink-0 sm:text-right">
                      <p className="tnum font-display text-3xl font-light">{formatQuoteMoney(snapshot.totalMinor, snapshot.currency)}</p>
                      <p className="tnum mt-1 text-sm text-[var(--ink-muted)]">
                        {accepted
                          ? "You accepted this quote"
                          : replaced
                            ? "Replaced by a newer quote"
                            : `${q.expiresAt > new Date() ? "Valid until" : "Expired"} ${q.expiresAt.toLocaleString("en-GB", { timeZone: "Africa/Kigali", dateStyle: "medium", timeStyle: "short" })}, Kigali time`}
                      </p>
                    </div>
                  </div>
                  <details open={e.service !== "FLIGHT" && q.id === latest?.id} className="mt-5">
                    <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium underline underline-offset-4">Read quote {q.number} and its terms</summary>
                    <div
                      className="mt-4 overflow-x-auto border border-[var(--line)] bg-white p-5 text-black"
                      tabIndex={0}
                      role="region"
                      aria-label={`Quote ${q.number}`}
                      dangerouslySetInnerHTML={{
                        __html: renderQuoteHtml(customerQuote(snapshot))
                          .replace(/^[\s\S]*?<body[^>]*>/, "")
                          .replace(/<\/body>[\s\S]*$/, "")
                          // The page already has its title.
                          .replace(/<(\/?)h1\b/g, "<$1h3"),
                      }}
                    />
                  </details>
                  <a href={`/account/enquiries/${e.reference}/quotes/${q.id}/download`} className="inline-flex min-h-11 items-center font-medium underline underline-offset-4">
                    Download quote {q.number} (PDF)
                  </a>
                </article>
              );
            })}
            <Pagination
              page={quotePage}
              pathname={`/account/enquiries/${e.reference}`}
              params={query}
              label="quotes"
              param="quotes"
              quiet
            />
          </AccountSection>

          {canAccept && (
            <section className="mt-10 bg-[var(--paper-sunken)] p-6 sm:p-8">
              <h2 className="text-2xl sm:text-[1.75rem]">Happy with this quote?</h2>
              <p className="mt-2 max-w-prose leading-relaxed text-[var(--ink-muted)]">
                Accepting tells us to go ahead on these terms. It doesn&rsquo;t take a payment, and nothing is confirmed until your
                payment is verified and the suppliers have confirmed their part.
              </p>
              <ClientCaseForm
                key={`${e.version}-accept`}
                accept
                hidden={{
                  command: "ACCEPT",
                  reference: e.reference,
                  quoteId: latest.id,
                  contentHash: latest.contentHash,
                  expectedVersion: e.version,
                }}
              />
            </section>
          )}
          {e.quoteAcceptance && (
            <p className="tnum mt-6 max-w-prose leading-relaxed text-[var(--ink-muted)]">
              You accepted on{" "}
              {e.quoteAcceptance.acceptedAt.toLocaleString("en-GB", { timeZone: "Africa/Kigali", dateStyle: "long", timeStyle: "short" })}, Kigali time.
              This isn&rsquo;t a ticket or a supplier&rsquo;s confirmation; those come separately.
            </p>
          )}
        </div>

        <aside className="min-w-0 border-t border-[var(--line-strong)] pt-6">
          <h2 className="text-2xl sm:text-[1.75rem]">Need something?</h2>
          <p className="mt-2 leading-relaxed text-[var(--ink-muted)]">
            Write to the desk about this request. If it&rsquo;s urgent,{" "}
            <Link href="/support" className="link-draw font-medium text-[var(--ink)]">see how to reach us now</Link>.
          </p>
          <ClientCaseForm hidden={{ command: "SUPPORT", reference: e.reference, intentKey: randomUUID() }} />
          {e.supportCases.length ? (
            <div className="mt-10">
              <h3 className="text-lg">What you&rsquo;ve written to us about</h3>
              <ul className="mt-2 divide-y divide-[var(--line)]">
                {e.supportCases.map((c) => (
                  <li key={c.reference} className="flex items-baseline justify-between gap-6 py-3 text-sm">
                    <span className="min-w-0">
                      {(SUPPORT_TOPICS as Record<string, string>)[c.category] ?? label(c.category)}
                      <span className="tnum block break-all text-[var(--ink-muted)]">{c.reference}</span>
                    </span>
                    <span className="shrink-0 font-semibold">{label(c.status)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </aside>
      </div>
    </>
  );
}
