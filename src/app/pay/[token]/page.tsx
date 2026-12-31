import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeftRight, ArrowRight, FileText, Info, Receipt, Scale, UserRound } from "lucide-react";
import { CollectionCheckout } from "@/components/booking/collection-checkout";
import { CheckoutSteps, TripSummary } from "@/components/booking/flight-checkout";
import c from "@/components/booking/flight-checkout.module.css";
import { FlightPaymentForm } from "@/components/booking/flight-payment-form";
import p from "@/components/booking/flight-payment.module.css";
import { BookingAssurance } from "@/components/booking/flight-shop";
import s from "@/components/booking/flight-shop.module.css";
import { FareCountdown } from "@/components/booking/fare-countdown";
import { PageShell } from "@/components/layout/page-shell";
import { Container } from "@/components/ui/primitives";
import { collectionCheckout } from "@/lib/collections/checkout";
import { OPEN_COLLECTIONS } from "@/lib/collections/rules";
import { formatQuoteMoney } from "@/lib/quote-rules";
import { getSite } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pay an invoice", robots: { index: false, follow: false } };

const KIND: Record<string, string> = { ADULT: "Adult", CHILD: "Child", INFANT: "Infant" };

export default async function PayInvoicePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[\w-]{43}$/.test(token)) notFound();
  const data = await collectionCheckout({ token });
  if (!data) notFound();
  if (!data.flight) return <PageShell><CollectionCheckout data={data} token={token} /></PageShell>;

  // A flight booked online: the third step of the same booking flow.
  const site = await getSite();
  const { fare, returning, places, travellers } = data.flight;
  const money = (n: number) => formatQuoteMoney(n, data.currency);
  const paidInFull = data.paidMinor >= data.totalMinor;
  const paying = !!data.attempt && OPEN_COLLECTIONS.includes(data.attempt.status);
  const first = fare.slices[0];
  const last = fare.slices.at(-1);
  const base = `/pay/${token}`;
  const lines = [
    { label: `Air fare, ${travellers.length} ${travellers.length === 1 ? "traveller" : "travellers"}, taxes and fees included`, amount: money(data.totalMinor) },
    ...(data.paidMinor > 0 && !paidInFull ? [{ label: "Paid so far", amount: money(data.paidMinor) }] : []),
  ];

  return (
    <PageShell>
      <section className={s.page}>
        <Container>
          <div className={c.top}>
            <CheckoutSteps current={paidInFull ? 3 : 2} />
            <h1 className={c.title}>
              {places[first?.from ?? ""] ?? first?.from}
              {returning ? <ArrowLeftRight aria-label="and back to" /> : <ArrowRight aria-label="to" />}
              {places[(returning ? first?.to : last?.to) ?? ""] ?? (returning ? first?.to : last?.to)}
            </h1>
          </div>

          {data.dueAt && !paidInFull && !paying ? (
            <div style={{ marginBottom: "1.25rem" }}><FareCountdown expiresAt={data.dueAt.toISOString()} back="/flights" /></div>
          ) : null}

          <div className={c.layout}>
            <div className={c.main}>
              {travellers.length ? (
                <section className={c.card} aria-labelledby="pay-travellers">
                  <header className={p.head}>
                    <h2 id="pay-travellers">Travellers</h2>
                    <p>{travellers.length} on this booking</p>
                  </header>
                  <ul className={p.people}>
                    {travellers.map((t, i) => (
                      <li key={i}>
                        <span><UserRound aria-hidden /></span>
                        <div><b>{t.name}</b><small>{KIND[t.kind] ?? t.kind}</small></div>
                      </li>
                    ))}
                  </ul>
                  {!paidInFull ? (
                    <p className={p.check}>
                      <Info aria-hidden />
                      <span>Each name must match the passport exactly. If one is wrong, call the desk on <a href={site.contact.phoneHref}>{site.contact.phone}</a> before you pay.</span>
                    </p>
                  ) : null}
                </section>
              ) : null}

              <FlightPaymentForm data={data} token={token} phone={site.contact.phone} phoneHref={site.contact.phoneHref} />
            </div>

            <TripSummary fare={fare} places={places} returning={returning} lines={lines}
              total={money(data.totalMinor)}
              note={data.dueAt && !paidInFull ? `Pay by ${data.dueAt.toLocaleString("en-GB", { timeZone: "Africa/Kigali", dateStyle: "medium", timeStyle: "short" })}, Kigali time. After that the airline can release the seats.` : ""}>
              <div className={p.links}>
                <a href={`${base}/receipt/invoice`}><FileText aria-hidden /> Download the invoice</a>
                {data.receipts.map((r) => (
                  <a key={r.reference} href={`${base}/receipt/${r.reference}`}><Receipt aria-hidden /> Receipt for {money(r.amountMinor)}</a>
                ))}
                <Link href="/legal/cancellation"><Scale aria-hidden /> Cancellation and refunds</Link>
                <p className={p.ref}>Reference {data.reference}</p>
              </div>
            </TripSummary>
          </div>

          <div style={{ marginTop: "2rem" }}>
            <BookingAssurance phone={site.contact.phone} phoneHref={site.contact.phoneHref} whatsapp={site.contact.whatsapp} legalName={site.legalName} />
          </div>
        </Container>
      </section>
    </PageShell>
  );
}
