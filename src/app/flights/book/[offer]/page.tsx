import type { Metadata } from "next";
import Link from "next/link";
import { randomUUID } from "node:crypto";
import { ArrowLeft, ArrowLeftRight, ArrowRight } from "lucide-react";
import { FareCountdown } from "@/components/booking/fare-countdown";
import { CheckoutSteps, FareIncludes, TripSummary } from "@/components/booking/flight-checkout";
import c from "@/components/booking/flight-checkout.module.css";
import airports from "@/data/flight-airports.json";
import { PageShell } from "@/components/layout/page-shell";
import { Container } from "@/components/ui/primitives";
import { BookingAssurance, ShopNotice, StaffPreview } from "@/components/booking/flight-shop";
import { getSite } from "@/lib/settings";
import { FxportSandboxForm } from "@/components/booking/fxport-sandbox-form";
import { TravellerForm } from "@/components/booking/flight-traveller-form";
import s from "@/components/booking/flight-shop.module.css";
import { airportCity } from "@/lib/flight-geography";
import { todayInRwanda } from "@/lib/flight-enquiry-schema";
import { kindOf, parseShopSearch, searchQuery } from "@/lib/flight-shop-rules";
import { fareFingerprint, priceFare, retailFlightPrice, ShopError, shopAvailability, type PricedFare, type ShopAvailability } from "@/lib/flight-shop";
import { sampleResults } from "@/lib/flight-results-sample";
import { requirePublicService } from "@/lib/publication";
import { factorFor } from "@/lib/fxport/mapping";
import { formatQuoteMoney } from "@/lib/quote-rules";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";
export const maxDuration = 180;
export const metadata: Metadata = { title: "Your flight", robots: { index: false, follow: false } };

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
const countries = [...new Set(airports.map((row) => row[2] as string))]
  .map((code) => ({ code, name: regionNames.of(code) ?? code }))
  .sort((a, b) => a.name.localeCompare(b.name));
const city = (code: string) => airportCity(code) ?? code;

export default async function FarePage({ params, searchParams }: {
  params: Promise<{ offer: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePublicService("FLIGHT");
  const [{ offer: offerId }, query, viewer, site] = await Promise.all([params, searchParams, getCurrentUser(), getSite()]);
  const today = todayInRwanda();
  const search = parseShopSearch(query, today);
  // An invented fare from the results sample, to review the design locally; never in production.
  const sample = process.env.NODE_ENV !== "production" && offerId.startsWith("sample-") && search.ok;
  const shop: ShopAvailability = sample
    ? { open: true, mode: "sandbox", config: { provider: "fxport", value: { ok: true, key: "sample", mode: "sandbox" } }, pricing: null, missing: [], ownerId: null }
    : await shopAvailability(viewer);
  const back = search.ok ? `/flights/book?${searchQuery(search.search)}` : "/flights#flight-request";

  if (!shop.open) {
    return (
      <PageShell>
        <section className={s.page}><Container>
          <ShopNotice title="Online booking is coming soon" action={<Link href="/flights#flight-request" className={s.secondary}>Ask the desk for fares</Link>}>
            <p>For now, send us your route and the Kigali desk replies with fares in writing.</p>
          </ShopNotice>
        </Container></section>
      </PageShell>
    );
  }

  let fare: PricedFare | null = null;
  let problem: string | null = null;
  try {
    const invented = sample && search.ok ? sampleResults(search.search).find((f) => f.id === offerId) : undefined;
    fare = invented
      ? { ...invented, documentsRequired: true, passengers: [{ id: "p1", type: "adult" }], holdable: false, priceGuaranteedUntil: null, mode: "sandbox" }
      : await priceFare(shop.config, offerId);
  } catch (error) {
    if (!(error instanceof ShopError)) throw error;
    problem = error.message;
  }

  const travellers = fare?.passengers.length ?? 0;
  const price = fare ? retailFlightPrice(shop.config, fare, travellers, shop.pricing) : null;
  const travelerPrices = fare?.travelerPrices ?? [];
  const travelerCost = travelerPrices.reduce((sum, p) => sum + p.totalMinor, 0);
  let allocated = 0;
  const checkout = price && travellers > 0 && (shop.config.provider === "duffel" || (!shop.missing.length && !fare?.requiresDocumentsReview && fare?.passengers.every(p => p.type)));

  const returning = search.ok && !!search.search.return;
  const places = fare ? Object.fromEntries([...new Set(fare.slices.flatMap(l => [l.from, l.to, ...l.segments.flatMap(seg => [seg.from, seg.to])]))].map(code => [code, city(code)])) : {};
  const lines = fare && price ? [
    // One line for the traveller: our service fee is in the total and shows to staff in the finance workspace.
    { label: `Air fare, ${travellers} ${travellers === 1 ? "traveller" : "travellers"}, taxes and fees included`, amount: formatQuoteMoney(price.totalRwf, "RWF") },
    ...(travelerCost > 0 && travelerPrices.length === travellers && travellers > 1 ? travelerPrices.map((p, i) => {
      const share = i === travellers - 1 ? price.totalRwf - allocated : Math.floor(price.totalRwf * p.totalMinor / travelerCost);
      allocated += share;
      return { label: `Traveller ${i + 1} (${p.type.toLowerCase().replaceAll("_", " ")}), share of total`, amount: formatQuoteMoney(share, "RWF") };
    }) : []),
  ] : [];
  const extraBags = fare?.ancillaryBags?.slice(0, 6).map(bag => [bag.quantity && `${bag.quantity} checked`, bag.weightKg && `${bag.weightKg} kg`, bag.totalMinor !== undefined && new Intl.NumberFormat("en-RW", { style: "currency", currency: fare.currency }).format(bag.totalMinor / factorFor(fare.currency))].filter(Boolean).join(", "));
  const includes = fare ? <FareIncludes fare={fare} extraBags={extraBags} /> : null;
  const payNote = !fare ? "" : shop.config.provider === "fxport"
    ? (fare.holdable ? "We request a reservation before payment. The airline can release the hold before the displayed deadline." : "The airline confirms availability and price again after payment. The desk can help with bags and seats.")
    : fare.holdable ? "The airline keeps these seats while you pay, so the price holds." : "This airline sells only for immediate payment: pay soon after you continue, while the price is current.";
  const last = fare?.slices.at(-1);

  return (
    <PageShell>
      <section className={s.page}>
        <Container>
          <div className={c.top}>
            <Link href={back} className={c.back}><ArrowLeft aria-hidden /> Back to results</Link>
            <CheckoutSteps current={1} />
            {shop.missing.length ? <StaffPreview missing={shop.missing} /> : null}
            {fare ? (
              <h1 className={c.title}>
                {city(fare.slices[0]?.from ?? "")}
                {returning ? <ArrowLeftRight aria-label="and back to" /> : <ArrowRight aria-label="to" />}
                {city(returning ? fare.slices[0]?.to ?? "" : last?.to ?? "")}
              </h1>
            ) : <h1 className={c.title}>Your flight</h1>}
          </div>

          {problem ? (
            <ShopNotice title="We could not check this fare" action={<Link href={back} className={s.secondary}>Back to results</Link>}><p>{problem}</p></ShopNotice>
          ) : !fare ? (
            <ShopNotice title="This fare has gone" action={<Link href={back} className={s.secondary}>See current fares</Link>}>
              <p>Airlines release seats at each price for a short time, and this one is no longer on sale. The results page has the fares available now.</p>
            </ShopNotice>
          ) : (
            <>
              {fare.expiresAt ? <div style={{ marginBottom: "1.25rem" }}><FareCountdown expiresAt={fare.expiresAt} back={back} /></div> : null}
              <div className={c.layout}>
                <div className={c.main}>
                  {shop.config.provider === "fxport" && shop.mode === "sandbox" && viewer?.role === "ADMIN" && !sample ? (
                    <>{includes}<FxportSandboxForm offerId={fare.id} holdable={fare.holdable} /></>
                  ) : checkout && price && shop.config.provider === "fxport" && !viewer && !sample ? (
                    <>
                      <ShopNotice title="Sign in to book" action={<Link className={s.select} href={`/sign-in?next=${encodeURIComponent(`/flights/book/${offerId}${search.ok ? `?${searchQuery(search.search)}` : ""}`)}`}>Sign in to continue</Link>}>
                        <p>Your account keeps your booking and e-ticket in one place, and lets the desk reach you if the airline changes anything. It takes a minute.</p>
                      </ShopNotice>
                      {includes}
                    </>
                  ) : checkout && price ? (
                    <TravellerForm
                      offerId={fare.id}
                      fareFingerprint={shop.config.provider === "fxport" ? fareFingerprint(fare) : undefined}
                      seats={fare.passengers.map((p) => ({ id: p.id, kind: kindOf(p.type) }))}
                      totalRwf={price.totalRwf}
                      breakdown={lines}
                      countries={countries}
                      submissionKey={randomUUID()}
                      today={today}
                      beforePay={includes}
                    />
                  ) : (
                    <>
                      <ShopNotice title="Booking paused" action={<Link href="/flights#flight-request" className={s.secondary}>Ask the desk</Link>}>
                        <p>{fare.requiresDocumentsReview ? "The airline requires a document review for this fare. Contact the desk to continue." : "Contact the flight desk to complete this booking."}</p>
                      </ShopNotice>
                      {includes}
                    </>
                  )}
                </div>
                <TripSummary fare={fare} places={places} returning={returning} lines={lines}
                  total={price ? formatQuoteMoney(price.totalRwf, "RWF") : new Intl.NumberFormat("en-RW", { style: "currency", currency: fare.currency }).format(fare.totalMinor / factorFor(fare.currency))}
                  note={payNote} />
              </div>

              <div style={{ marginTop: "2rem" }}>
                <BookingAssurance phone={site.contact.phone} phoneHref={site.contact.phoneHref} whatsapp={site.contact.whatsapp} legalName={site.legalName} />
              </div>
            </>
          )}
        </Container>
      </section>
    </PageShell>
  );
}
