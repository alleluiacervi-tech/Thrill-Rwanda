import type { Metadata } from "next";
import Link from "next/link";
import { randomUUID } from "node:crypto";
import { Armchair, ArrowLeft, Clapperboard, Plug, Wifi } from "lucide-react";
import { FareCountdown } from "@/components/booking/fare-countdown";
import { aircraftName } from "@/components/booking/flight-shop";
import { bagFacts } from "@/lib/flight-baggage";
import airports from "@/data/flight-airports.json";
import { PageShell } from "@/components/layout/page-shell";
import { Container } from "@/components/ui/primitives";
import { AirlineMark, BookingAssurance, ShopNotice, StaffPreview } from "@/components/booking/flight-shop";
import { getSite } from "@/lib/settings";
import { FxportSandboxForm } from "@/components/booking/fxport-sandbox-form";
import { TravellerForm } from "@/components/booking/flight-traveller-form";
import s from "@/components/booking/flight-shop.module.css";
import { airportCity } from "@/lib/flight-geography";
import { todayInRwanda } from "@/lib/flight-enquiry-schema";
import { CABIN_LABEL, kindOf, parseShopSearch, searchQuery } from "@/lib/flight-shop-rules";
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
const when = (local: string) =>
  new Date(`${local.slice(0, 16)}:00Z`).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" });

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

  return (
    <PageShell>
      <section className={s.page}>
        <Container>
          <div className={s.head}>
            <Link href={back} className={s.secondary} style={{ justifySelf: "start" }}><ArrowLeft size={15} aria-hidden /> Back to results</Link>
            {shop.missing.length ? <StaffPreview missing={shop.missing} /> : null}
            <h1 className={s.title}>Your flight</h1>
          </div>

          {problem ? (
            <ShopNotice title="We could not check this fare" action={<Link href={back} className={s.secondary}>Back to results</Link>}><p>{problem}</p></ShopNotice>
          ) : !fare ? (
            <ShopNotice title="This fare has gone" action={<Link href={back} className={s.secondary}>See current fares</Link>}>
              <p>Airlines release seats at each price for a short time, and this one is no longer on sale. The results page has the fares available now.</p>
            </ShopNotice>
          ) : (
            <>
              {fare.expiresAt ? <FareCountdown expiresAt={fare.expiresAt} back={back} /> : null}
              <div className={s.chosen} style={{ marginBottom: "1.5rem" }}>
                <div className={s.panel}>
                  <AirlineMark airline={fare.airline} />
                  {fare.slices.map((slice, i) => (
                    <div key={i} className={s.flights}>
                      <p className={s.panelTitle}>
                        {fare.slices.length > 1 ? (search.ok && search.search.return ? (i === 0 ? "Outbound: " : "Return: ") : `Flight ${i + 1} · `) : ""}{city(slice.from)} to {city(slice.to)}
                        <small style={{ display: "block", fontFamily: "inherit", fontSize: "0.85rem", color: "var(--color-bone-600)" }}>
                          {slice.duration}, {slice.stops === 0 ? "nonstop" : `${slice.stops} stop${slice.stops > 1 ? "s" : ""}`}
                        </small>
                      </p>
                      {slice.segments.map((seg) => (
                        <div key={`${seg.flight}-${seg.departLocal}`} className={s.flight}>
                          <b>{seg.flight}</b>
                          <span>
                            {seg.fromName || city(seg.from)} ({seg.from}) {when(seg.departLocal)} {seg.fromZone ? ` · ${seg.fromZone}` : ""}{seg.terminal ? ` · Terminal ${seg.terminal}` : ""}
                            <small>to {seg.toName || city(seg.to)} ({seg.to}), arrives {when(seg.arriveLocal)} {seg.toZone ?? "local time"}{seg.arrivalTerminal ? ` · Terminal ${seg.arrivalTerminal}` : ""}</small>
                            {(seg.operating || seg.aircraft || seg.cabin) && <small>{[seg.operating && `Operated by ${seg.operating}`, seg.aircraft && aircraftName(seg.aircraft), seg.cabin && CABIN_LABEL[seg.cabin]].filter(Boolean).join(" · ")}</small>}
                            {seg.connectionMinutes !== undefined && <small>{Math.floor(seg.connectionMinutes / 60)}h {seg.connectionMinutes % 60}m connection{slice.segments[slice.segments.indexOf(seg) - 1]?.arriveLocal.slice(0, 10) < seg.departLocal.slice(0, 10) ? ", overnight" : ""}</small>}
                            {slice.segments.indexOf(seg) > 0 && slice.segments[slice.segments.indexOf(seg) - 1].to !== seg.from && <small>Airport change before this flight</small>}
                          </span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
                <div className={s.panel}>
                  <p className={s.panelTitle}>Fare rules</p>
                  <dl className={s.rules}>
                    {fare.fareBrand ? <><dt>Fare</dt><dd>{fare.fareBrand}</dd></> : null}
                    {(() => {
                      const bags = bagFacts(fare);
                      if (!bags) return <><dt>Baggage</dt><dd>{fare.baggage}</dd></>;
                      return <>
                        <dt>Checked bags</dt>
                        <dd>{bags.checked}{bags.short !== "No checked bag" && bags.short ? <small>{bags.source
                          ? <>From the airline&apos;s <a href={bags.source} target="_blank" rel="noopener noreferrer">baggage rules</a>. Your e-ticket confirms the allowance.</>
                          : "The airline sets the weight of each bag and prints it on your e-ticket. The desk can confirm it before you pay."}</small> : null}</dd>
                        <dt>Cabin bag</dt><dd>{bags.cabin}</dd>
                      </>;
                    })()}
                    {fare.onboard ? <><dt>On board</dt><dd><ul className={s.onboard}>
                      {fare.onboard.legroom ? <li><Armchair aria-hidden />{fare.onboard.legroom}-inch seat pitch</li> : null}
                      {fare.onboard.wifi ? <li><Wifi aria-hidden />{fare.onboard.wifi === "free" ? "Free Wi-Fi" : "Wi-Fi, paid on board"}</li> : null}
                      {fare.onboard.power ? <li><Plug aria-hidden />Power at the seat</li> : null}
                      {fare.onboard.entertainment ? <li><Clapperboard aria-hidden />Entertainment</li> : null}
                    </ul><small>As the airline describes this fare. Aircraft can change.</small></dd></> : null}
                    <dt>Changes</dt><dd>{fare.changeRule}</dd>
                    <dt>Refunds</dt><dd>{fare.refundRule}</dd>
                    {fare.issuedBy ? <><dt>Ticket issued by</dt><dd>{fare.issuedBy.name}<small>The airline whose ticket and rules govern this fare. You fly and check in with the airlines shown above.</small></dd></> : null}
                    {shop.config.provider === "fxport" && fare.expiresAt && <><dt>Book before</dt><dd>{new Date(fare.expiresAt).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Kigali" })}, Kigali time</dd></>}
                    {fare.ancillaryBags?.length ? <><dt>Extra bags</dt><dd>
                      <ul>{fare.ancillaryBags.slice(0, 6).map((bag, i) => <li key={i}>{[bag.quantity && `${bag.quantity} checked`, bag.weightKg && `${bag.weightKg} kg`, bag.totalMinor !== undefined && new Intl.NumberFormat("en-RW", { style: "currency", currency: fare.currency }).format(bag.totalMinor / factorFor(fare.currency))].filter(Boolean).join(" · ")}</li>)}</ul>
                      Contact the desk to confirm which travellers and flights qualify and to add baggage.
                    </dd></> : null}
                  </dl>
                  <p className={s.payNote}>
                    {shop.config.provider === "fxport" ? (fare.holdable ? "We request a reservation before payment. The airline can release the hold before the displayed deadline." : "The airline confirms availability and price again after payment. The flight desk can help with bags and seats.") : fare.holdable
                      ? "The airline keeps these seats while you pay, so the price holds."
                      : "This airline sells only for immediate payment: pay soon after you continue, while the price is current."}
                  </p>
                </div>
              </div>

              <div style={{ marginBottom: "1.5rem" }}>
                <BookingAssurance phone={site.contact.phone} phoneHref={site.contact.phoneHref} whatsapp={site.contact.whatsapp} />
              </div>

              {shop.config.provider === "fxport" && shop.mode === "sandbox" && viewer?.role === "ADMIN" ? (
                <FxportSandboxForm offerId={fare.id} holdable={fare.holdable} />
              ) : checkout && price && shop.config.provider === "fxport" && !viewer ? (
                <ShopNotice title="Sign in to continue" action={<Link className={s.secondary} href={`/sign-in?next=${encodeURIComponent(`/flights/book/${offerId}${search.ok ? `?${searchQuery(search.search)}` : ""}`)}`}>Sign in</Link>}>
                  <p>Your account gives you access to your booking and e-ticket.</p>
                </ShopNotice>
              ) : checkout && price ? (
                <TravellerForm
                  offerId={fare.id}
                  fareFingerprint={shop.config.provider === "fxport" ? fareFingerprint(fare) : undefined}
                  seats={fare.passengers.map((p) => ({ id: p.id, kind: kindOf(p.type) }))}
                  totalRwf={price.totalRwf}
                  breakdown={[
                    // One line for the traveller: our service fee is in the total and shows to staff in the finance workspace.
                    { label: `Air fare, ${travellers} ${travellers === 1 ? "traveller" : "travellers"}, taxes and fees included`, amount: formatQuoteMoney(price.totalRwf, "RWF") },
                    ...(travelerCost > 0 && travelerPrices.length === travellers && travellers > 1 ? travelerPrices.map((p, i) => {
                      const share = i === travellers - 1 ? price.totalRwf - allocated : Math.floor(price.totalRwf * p.totalMinor / travelerCost);
                      allocated += share;
                      return { label: `Traveller ${i + 1} (${p.type.toLowerCase().replaceAll("_", " ")}), share of total`, amount: formatQuoteMoney(share, "RWF") };
                    }) : []),
                  ]}
                  countries={countries}
                  submissionKey={randomUUID()}
                  today={today}
                />
              ) : (
                <ShopNotice title="Booking paused" action={<Link href="/flights#flight-request" className={s.secondary}>Ask the desk</Link>}>
                  <p>{fare.requiresDocumentsReview ? "The airline requires a document review for this fare. Contact the desk to continue." : "Contact the flight desk to complete this booking."}</p>
                </ShopNotice>
              )}
            </>
          )}
        </Container>
      </section>
    </PageShell>
  );
}
