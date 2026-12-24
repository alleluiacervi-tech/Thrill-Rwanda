import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AccountHead, AccountSection } from "@/components/dashboard/account-ui";
import { Button } from "@/components/ui/button";
import { ChangeDates } from "@/components/ticketing/date-change-client";
import { DateChangeCard } from "@/components/ticketing/date-change-view";
import { ClientChooseButton, ClientRequestForm } from "@/components/ticketing/ticketing-forms";
import { DeadlineChip, FlightCard, StageTracker } from "@/components/ticketing/ticketing-ui";
import { Badge } from "@/components/ui/primitives";
import { DATE_CHANGE, journeyChoices } from "@/lib/date-change-rules";
import { clientDateChanges, detailsOf } from "@/lib/date-changes";
import { label } from "@/lib/enquiry-workflow";
import { todayInRwanda } from "@/lib/flight-enquiry-schema";
import { requireUser } from "@/lib/session";
import { getSite } from "@/lib/settings";
import { readClientTrip } from "@/lib/ticketing";
import { isServiceOpen, money2, SERVICE_KIND_LABEL, type ServiceKind, type TicketingStatus } from "@/lib/ticketing-rules";

export const metadata: Metadata = { title: "Your trip", robots: { index: false, follow: false } };

const name = (p: { title: string; givenNames: string; surname: string }) => `${p.title ? `${p.title} ` : ""}${p.givenNames} ${p.surname}`.toUpperCase();

export default async function Page({ params }: { params: Promise<{ reference: string }> }) {
  const user = await requireUser("/account/enquiries");
  const { reference } = await params;
  const trip = await readClientTrip(user.id, reference);
  if (!trip) notFound();
  const { enquiry, file } = trip;
  const back = { href: `/account/enquiries/${enquiry.reference}`, label: "Your request" };
  if (!file) {
    return (
      <>
        <AccountHead title="Your flights" lede={`Reference ${enquiry.reference}`} back={back} />
        <AccountSection title="We are preparing your flights" lede="Your travel desk will add fare options and tickets here as soon as they are ready. Quote your reference when you contact us about this request." />
      </>
    );
  }
  const status = file.status as TicketingStatus;
  const issued = status === "ISSUED" || status === "CLOSED";
  const chosen = file.options.find((o) => o.selected);
  const canChoose = status === "OPTIONS" && !!file.optionsSharedAt && (enquiry.clientAccess.length === 0 || enquiry.clientAccess[0]!.canAccept);
  const active = file.passengers.filter((p) => p.status === "ACTIVE").map((p) => ({ id: p.id, name: name(p) }));
  const now = new Date();

  // Date changes: each flight on the ticket, what can still move, and the requests already made.
  const site = await getSite();
  const today = todayInRwanda(now);
  const canApprove = enquiry.clientAccess.length ? enquiry.clientAccess[0]!.canAccept : enquiry.corporateAccess.length > 0;
  const changes = await clientDateChanges(file.requests, now);
  const openChange = new Set(file.requests.filter((r) => r.kind === DATE_CHANGE && isServiceOpen(r.status)).map((r) => detailsOf(r)?.journey));
  const choices = chosen && issued ? journeyChoices(chosen.segments, openChange, today) : [];
  const others = file.requests.filter((r) => r.kind !== DATE_CHANGE);
  return (
    <>
      <AccountHead
        title="Your flights"
        lede={file.pnr ? `Airline booking reference ${file.pnr}. Ours is ${enquiry.reference}.` : `Reference ${enquiry.reference}`}
        back={back}
        action={issued ? (
          <Button href={`/account/enquiries/${enquiry.reference}/trip/itinerary`} prefetch={false} variant="accent">Download itinerary</Button>
        ) : undefined}
      />
      <StageTracker status={status} />

      {status === "OPTIONS" && file.options.length > 0 && (
        <AccountSection title="Choose your fare" lede="These prices were checked for you and are held until the time shown. Choosing a fare does not take any payment; we confirm the price and send payment instructions next.">
          <div className="space-y-12 pt-6">
            {file.options.map((o) => (
              <section key={o.id} className="space-y-3" aria-labelledby={`opt-${o.id}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 id={`opt-${o.id}`} className="text-xl">{o.label}{o.selected && <Badge tone="forest" className="ml-3 align-middle">Your choice</Badge>}</h3>
                    <p className="mt-1 text-sm text-[var(--ink-muted)]">Price held <DeadlineChip deadline={o.validUntil} now={now} /></p>
                  </div>
                  <p className="font-display text-3xl tabular-nums">{money2(o.totalMinor, o.currency)}</p>
                </div>
                {o.segments.map((s) => <FlightCard key={s.id} segment={s} />)}
                <dl className="grid gap-3 text-sm sm:grid-cols-3">
                  {([["Baggage", o.baggage], ["Changes", o.changeRule], ["Refunds", o.refundRule]] as const).filter(([, v]) => v).map(([k, v]) => <div key={k}><dt className="font-semibold">{k}</dt><dd className="text-[var(--ink-muted)]">{v}</dd></div>)}
                </dl>
                {canChoose && o.validUntil > now && <ClientChooseButton reference={enquiry.reference} optionId={o.id} chosen={o.selected} />}
                {canChoose && o.validUntil <= now && <p className="text-sm text-[#9b2c1f]">This price has expired. Ask us for a refreshed price.</p>}
              </section>
            ))}
          </div>
        </AccountSection>
      )}
      {status === "OPTIONS" && file.options.length === 0 && (
        <AccountSection title="Fare options are on their way" lede="We are checking live prices. You will be told when they are ready to compare." />
      )}

      {status !== "OPTIONS" && chosen && (
        <AccountSection
          title={issued ? "Your flights" : "Your chosen fare"}
          lede={issued ? "Times are local to each airport."
            : status === "AWAITING_PAYMENT" ? `${chosen.label}, ${money2(chosen.totalMinor, chosen.currency)}. Complete payment from your request page so we can issue your tickets.`
            : `${chosen.label}, ${money2(chosen.totalMinor, chosen.currency)}. Your payment is verified and we are preparing your tickets.`}>
          <div className="space-y-4 pt-6">{chosen.segments.map((s) => <FlightCard key={s.id} segment={s} />)}</div>
          {!issued && <p className="mt-4"><Link href={`/account/enquiries/${enquiry.reference}`} className="underline">Go to your request and payment</Link></p>}
        </AccountSection>
      )}

      {issued && (
        <AccountSection title="Travellers and e-tickets" lede="Check each name against the passport before you travel. If anything is wrong, tell us straight away.">
          {file.externalProvider === "FXPORT" && <a className="mt-4 inline-block font-medium underline underline-offset-4" href={`/account/enquiries/${enquiry.reference}/trip/ticket`}>Open your e-ticket (PDF)</a>}
          <ul className="mt-3 divide-y divide-[var(--line)]">
            {file.passengers.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span className="font-medium">{name(p)} <span className="ml-2 text-sm font-normal text-[var(--ink-muted)]">{label(p.kind)}</span></span>
                <span className="flex items-center gap-3 tabular-nums">
                  {p.ticketNumber ? `${p.ticketNumber.slice(0, 3)} ${p.ticketNumber.slice(3)}` : "Pending"}
                  {p.status !== "ACTIVE" && <Badge tone="outline">{label(p.status)}</Badge>}
                </span>
              </li>
            ))}
          </ul>
        </AccountSection>
      )}

      {changes.length > 0 && (
        <AccountSection title="Your date changes" lede="Follow each change from the airline's answer to your new ticket.">
          <div className="space-y-5 pt-6">
            {changes.map((c) => (
              <DateChangeCard key={c.id} reference={enquiry.reference} change={c} canApprove={canApprove} name={user.name ?? enquiry.name}
                phone={site.contact.phone} phoneHref={site.contact.phoneHref} />
            ))}
          </div>
        </AccountSection>
      )}

      {status === "ISSUED" && choices.length > 0 && (
        <AccountSection title="Change your travel dates" lede="Staying longer or leaving earlier? Pick the flight to move and the date you want. We ask the airline and show you the full cost before anything is charged.">
          <div className="pt-6"><ChangeDates reference={enquiry.reference} journeys={choices} passengers={active} changeRule={chosen?.changeRule ?? ""}
            phone={site.contact.phone} phoneHref={site.contact.phoneHref} /></div>
        </AccountSection>
      )}

      {status === "ISSUED" && (
        <AccountSection title="Something else?" lede="A name correction, a different route or a refund. Airlines set the fees and rules, so we confirm the cost with you before we do anything.">
          <details className="group mt-4">
            <summary className="cursor-pointer text-sm font-semibold underline underline-offset-4">Send another request</summary>
            <div className="mt-4"><ClientRequestForm reference={enquiry.reference} passengers={active} /></div>
          </details>
        </AccountSection>
      )}
      {others.length > 0 && (
        <AccountSection title="Your other requests">
          <ul className="divide-y divide-[var(--line)]">
            {others.map((r) => (
              <li key={r.id} className="py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{SERVICE_KIND_LABEL[r.kind as ServiceKind] ?? label(r.kind)}</p>
                  <Badge tone={isServiceOpen(r.status) ? "sun" : "neutral"}>{label(r.status)}</Badge>
                </div>
                <p className="mt-1 text-sm">{r.description}</p>
                {r.resolution && <p className="mt-2 text-sm"><strong>From us: </strong>{r.resolution}</p>}
              </li>
            ))}
          </ul>
        </AccountSection>
      )}
    </>
  );
}
